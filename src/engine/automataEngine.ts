import {
  AutomatonMachine,
  BatchTestResult,
  SimulationStep,
  StateNode,
  TransitionEdge,
} from './types';
import {
  isTransducerType,
  simulateTransducer,
  validateTransducerStructure,
} from './transducerEngine';
import {
  simulateTuringMachine,
  validateTuringMachineStructure,
} from './turingEngine';

export const EPSILON = 'ε';

export function isEpsilonSymbol(sym: string): boolean {
  const s = sym.trim();
  return s === '' || s === EPSILON || s === 'eps' || s === 'λ';
}

export function normalizeSymbol(sym: string): string {
  return isEpsilonSymbol(sym) ? EPSILON : sym.trim();
}

export function formatTransitionLabel(edge: TransitionEdge, type: AutomatonMachine['type']): string {
  const syms = edge.symbols.length > 0 ? edge.symbols.join(', ') : EPSILON;
  if (type === 'PDA') {
    const pop = edge.pop && edge.pop.trim() !== '' ? edge.pop : EPSILON;
    const push = edge.push && edge.push.trim() !== '' ? edge.push : EPSILON;
    return `${syms}, ${pop} → ${push}`;
  }
  if (type === 'Mealy') {
    const out = edge.output !== undefined && edge.output.trim() !== '' ? edge.output : EPSILON;
    return `${syms} / ${out}`;
  }
  if (type === 'TM') {
    if (edge.tmRules && edge.tmRules.length > 0) {
      return edge.tmRules.map((r) => `${r.read}→${r.write},${r.move}`).join(' | ');
    }
    return `${syms} → ${syms}, R`;
  }
  return syms;
}

/**
 * Compute epsilon-closure for a set of state IDs.
 */
export function computeEpsilonClosure(
  stateIds: string[],
  transitions: TransitionEdge[]
): { states: string[]; usedTransitionIds: string[] } {
  const visited = new Set<string>(stateIds);
  const usedTransitionIds = new Set<string>();
  const queue = [...stateIds];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const t of transitions) {
      if (t.from === current && t.symbols.some(isEpsilonSymbol)) {
        usedTransitionIds.add(t.id);
        if (!visited.has(t.to)) {
          visited.add(t.to);
          queue.push(t.to);
        }
      }
    }
  }

  return {
    states: Array.from(visited),
    usedTransitionIds: Array.from(usedTransitionIds),
  };
}

/**
 * Simulate DFA / NFA / eNFA / PDA step-by-step on an input string.
 */
export function simulateMachine(machine: AutomatonMachine, rawInput: string): SimulationStep[] {
  const input = rawInput.trim();
  const symbols = input.length === 0 ? [] : input.split('');
  const initialStates = machine.states.filter((s) => s.isInitial);

  if (initialStates.length === 0) {
    return [
      {
        stepIndex: 0,
        symbolRead: null,
        activeStateIds: [],
        activeTransitionIds: [],
        status: 'rejected',
        message: 'No initial state defined.',
      },
    ];
  }

  if (machine.type === 'PDA') {
    return simulatePDA(machine, symbols, initialStates[0]);
  }

  if (isTransducerType(machine.type)) {
    return simulateTransducer(machine, rawInput);
  }

  if (machine.type === 'TM') {
    return simulateTuringMachine(machine, rawInput);
  }

  const startIds = initialStates.map((s) => s.id);
  const initialClosure =
    machine.type === 'eNFA' || machine.type === 'NFA'
      ? computeEpsilonClosure(startIds, machine.transitions)
      : { states: [startIds[0]], usedTransitionIds: [] };

  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const steps: SimulationStep[] = [];

  const isAcceptedNow = (ids: string[]) => ids.some((id) => acceptSet.has(id));

  if (symbols.length === 0) {
    const accepted = isAcceptedNow(initialClosure.states);
    steps.push({
      stepIndex: 0,
      symbolRead: null,
      activeStateIds: initialClosure.states,
      activeTransitionIds: initialClosure.usedTransitionIds,
      status: accepted ? 'accepted' : 'rejected',
      message: accepted
        ? 'Empty string accepted in initial state.'
        : 'Empty string rejected — initial state is not accepting.',
    });
    return steps;
  }

  steps.push({
    stepIndex: 0,
    symbolRead: null,
    activeStateIds: initialClosure.states,
    activeTransitionIds: initialClosure.usedTransitionIds,
    status: 'ready',
    message: `Ready · ${symbols.length} symbol${symbols.length === 1 ? '' : 's'}`,
  });

  let currentStates = initialClosure.states;

  for (let i = 0; i < symbols.length; i++) {
    const ch = symbols[i];
    const nextStateSet = new Set<string>();
    const firedTransitions = new Set<string>();

    for (const sid of currentStates) {
      const matching = machine.transitions.filter(
        (t) => t.from === sid && t.symbols.includes(ch)
      );
      if (machine.type === 'DFA' && matching.length > 0) {
        nextStateSet.add(matching[0].to);
        firedTransitions.add(matching[0].id);
      } else {
        for (const t of matching) {
          nextStateSet.add(t.to);
          firedTransitions.add(t.id);
        }
      }
    }

    let nextStates = Array.from(nextStateSet);
    if ((machine.type === 'eNFA' || machine.type === 'NFA') && nextStates.length > 0) {
      const closure = computeEpsilonClosure(nextStates, machine.transitions);
      nextStates = closure.states;
      closure.usedTransitionIds.forEach((id) => firedTransitions.add(id));
    }

    const isLast = i === symbols.length - 1;

    if (nextStates.length === 0) {
      steps.push({
        stepIndex: i + 1,
        symbolRead: ch,
        activeStateIds: [],
        activeTransitionIds: [],
        status: 'rejected',
        message: `Halted — no transition on '${ch}' at symbol ${i + 1}.`,
      });
      return steps;
    }

    const accepted = isLast && isAcceptedNow(nextStates);
    const status = isLast ? (accepted ? 'accepted' : 'rejected') : 'running';

    const stateLabels = nextStates
      .map((id) => machine.states.find((s) => s.id === id)?.label ?? id)
      .join(', ');

    steps.push({
      stepIndex: i + 1,
      symbolRead: ch,
      activeStateIds: nextStates,
      activeTransitionIds: Array.from(firedTransitions),
      status,
      message: isLast
        ? accepted
          ? `Accepted in {${stateLabels}}`
          : `Rejected in {${stateLabels}}`
        : `Read '${ch}' → {${stateLabels}}`,
    });

    currentStates = nextStates;
  }

  return steps;
}

interface PDAConfig {
  stateId: string;
  index: number;
  stack: string[];
  trace: {
    symbolRead: string | null;
    stateId: string;
    transitionId: string | null;
    stack: string[];
  }[];
}

function simulatePDA(
  machine: AutomatonMachine,
  symbols: string[],
  startState: StateNode
): SimulationStep[] {
  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const initialConfig: PDAConfig = {
    stateId: startState.id,
    index: 0,
    stack: ['$'],
    trace: [
      {
        symbolRead: null,
        stateId: startState.id,
        transitionId: null,
        stack: ['$'],
      },
    ],
  };

  const queue: PDAConfig[] = [initialConfig];
  const visited = new Set<string>();
  let bestConfig: PDAConfig = initialConfig;
  let acceptingConfig: PDAConfig | null = null;
  let iterations = 0;
  const MAX_ITERATIONS = 8000;
  const MAX_TRACE_LEN = Math.max(40, symbols.length * 6 + 20);

  // Collect multi-character stack symbols declared by `pop` (or space-separated `push`) so single-char pushes like "aSb" still split per character
  const multiCharStackSyms = Array.from(
    new Set(
      machine.transitions
        .flatMap((t) => [
          t.pop ?? '',
          ...(t.push && /\s/.test(t.push.trim()) ? t.push.trim().split(/\s+/) : []),
        ])
        .map((s) => s.trim())
        .filter((s) => s.length > 1 && !isEpsilonSymbol(s))
    )
  ).sort((a, b) => b.length - a.length);

  const tokenizePush = (raw: string): string[] => {
    const trimmed = raw.trim();
    if (isEpsilonSymbol(trimmed)) return [];
    if (/\s/.test(trimmed)) return trimmed.split(/\s+/).filter(Boolean);
    if (multiCharStackSyms.length === 0) return trimmed.split('');
    const out: string[] = [];
    let pos = 0;
    while (pos < trimmed.length) {
      let matched: string | null = null;
      for (const sym of multiCharStackSyms) {
        if (trimmed.startsWith(sym, pos)) {
          matched = sym;
          break;
        }
      }
      if (matched) {
        out.push(matched);
        pos += matched.length;
      } else {
        out.push(trimmed[pos]);
        pos += 1;
      }
    }
    return out;
  };

  while (queue.length > 0 && iterations < MAX_ITERATIONS) {
    iterations++;
    const cfg = queue.shift()!;
    const key = `${cfg.stateId}|${cfg.index}|${cfg.stack.join('\u001F')}`;
    if (visited.has(key)) continue;
    visited.add(key);

    if (cfg.index > bestConfig.index || (cfg.index === bestConfig.index && cfg.trace.length > bestConfig.trace.length)) {
      bestConfig = cfg;
    }

    if (cfg.index === symbols.length && acceptSet.has(cfg.stateId)) {
      acceptingConfig = cfg;
      break;
    }

    if (cfg.trace.length > MAX_TRACE_LEN) continue;

    const outgoing = machine.transitions.filter((t) => t.from === cfg.stateId);
    const currentChar = cfg.index < symbols.length ? symbols[cfg.index] : null;
    const topOfStack = cfg.stack.length > 0 ? cfg.stack[cfg.stack.length - 1] : null;

    for (const t of outgoing) {
      for (const rawSym of t.symbols) {
        const isEpsRead = isEpsilonSymbol(rawSym);
        if (!isEpsRead && rawSym !== currentChar) continue;

        const popSym = t.pop ? t.pop.trim() : EPSILON;
        const isEpsPop = isEpsilonSymbol(popSym);
        if (!isEpsPop && topOfStack !== popSym) continue;

        const nextStack = [...cfg.stack];
        if (!isEpsPop) {
          nextStack.pop();
        }

        const pushSym = t.push ? t.push.trim() : EPSILON;
        if (!isEpsilonSymbol(pushSym)) {
          // Push right-to-left so leftmost symbol is on top
          const tokensToPush = tokenizePush(pushSym);
          for (let k = tokensToPush.length - 1; k >= 0; k--) {
            nextStack.push(tokensToPush[k]);
          }
        }

        if (nextStack.length > 64) continue;

        const nextIndex = isEpsRead ? cfg.index : cfg.index + 1;
        const nextCfg: PDAConfig = {
          stateId: t.to,
          index: nextIndex,
          stack: nextStack,
          trace: [
            ...cfg.trace,
            {
              symbolRead: isEpsRead ? EPSILON : rawSym,
              stateId: t.to,
              transitionId: t.id,
              stack: nextStack,
            },
          ],
        };
        queue.push(nextCfg);
      }
    }
  }

  const chosen = acceptingConfig ?? bestConfig;
  const accepted = acceptingConfig !== null;

  return chosen.trace.map((item, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === chosen.trace.length - 1;
    const label = machine.states.find((s) => s.id === item.stateId)?.label ?? item.stateId;
    const status = isLast
      ? accepted
        ? 'accepted'
        : 'rejected'
      : isFirst
      ? 'ready'
      : 'running';

    return {
      stepIndex: idx,
      symbolRead: item.symbolRead,
      activeStateIds: [item.stateId],
      activeTransitionIds: item.transitionId ? [item.transitionId] : [],
      stack: item.stack,
      status,
      message: isFirst
        ? `Ready · Stack [${item.stack.join(' ')}]`
        : isLast
        ? accepted
          ? `Accepted in ${label} · Stack [${item.stack.join(' ')}]`
          : `Rejected in ${label} · Stack [${item.stack.join(' ')}]`
        : `Read '${item.symbolRead}' → ${label} · Stack [${item.stack.join(' ')}]`,
    };
  });
}

export function runBatchTests(
  machine: AutomatonMachine,
  inputs: { input: string; expected?: boolean; expectedOutput?: string }[]
): BatchTestResult[] {
  return inputs.map(({ input, expected, expectedOutput }) => {
    const steps = simulateMachine(machine, input);
    const last = steps[steps.length - 1];
    const finalLabels = last.activeStateIds.map(
      (id) => machine.states.find((s) => s.id === id)?.label ?? id
    );
    const output = last.outputSoFar;
    const accepted =
      expectedOutput !== undefined
        ? last.status === 'accepted' && output === expectedOutput
        : last.status === 'accepted';
    return {
      input,
      accepted,
      stepsCount: Math.max(0, steps.length - 1),
      finalStates: finalLabels,
      expected,
      ...(output !== undefined ? { output } : {}),
      ...(expectedOutput !== undefined ? { expectedOutput } : {}),
    };
  });
}

/**
 * Validate structural properties of a machine.
 */
export function validateMachineStructure(machine: AutomatonMachine): string[] {
  if (isTransducerType(machine.type)) {
    return validateTransducerStructure(machine);
  }
  if (machine.type === 'TM') {
    return validateTuringMachineStructure(machine);
  }

  const warnings: string[] = [];
  const initials = machine.states.filter((s) => s.isInitial);
  if (initials.length === 0) {
    warnings.push('No initial state is set.');
  } else if (initials.length > 1) {
    warnings.push('Multiple initial states detected.');
  }

  if (machine.states.filter((s) => s.isAccept).length === 0) {
    warnings.push('No accepting state is set — all strings will be rejected.');
  }

  const alphabet = getAlphabet(machine);

  if (machine.type === 'DFA') {
    for (const s of machine.states) {
      const seen = new Set<string>();
      for (const t of machine.transitions.filter((e) => e.from === s.id)) {
        for (const sym of t.symbols) {
          if (isEpsilonSymbol(sym)) {
            warnings.push(`State ${s.label} has an ε-transition (invalid in DFA mode).`);
          } else if (seen.has(sym)) {
            warnings.push(`State ${s.label} has duplicate transitions on '${sym}' (nondeterministic).`);
          }
          seen.add(sym);
        }
      }
      for (const sym of alphabet) {
        if (!seen.has(sym)) {
          warnings.push(`State ${s.label} is missing a transition on '${sym}' (incomplete DFA).`);
        }
      }
    }
  }

  // Reachability & Dead-State Analysis (DFA / NFA / ε-NFA)
  if (
    (machine.type === 'DFA' || machine.type === 'NFA' || machine.type === 'eNFA') &&
    initials.length > 0 &&
    machine.states.length > 0
  ) {
    const reachable = new Set<string>(initials.map((s) => s.id));
    const q = initials.map((s) => s.id);
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const t of machine.transitions) {
        if (t.from === cur && !reachable.has(t.to)) {
          reachable.add(t.to);
          q.push(t.to);
        }
      }
    }

    const unreachable = machine.states.filter((s) => !reachable.has(s.id));
    if (unreachable.length > 0) {
      const names = unreachable.map((s) => s.label).join(', ');
      warnings.push(
        `Unreachable state${unreachable.length === 1 ? '' : 's'} detected: ${names}.`
      );
    }

    const accepts = machine.states.filter((s) => s.isAccept);
    if (accepts.length > 0) {
      const coReachable = new Set<string>(accepts.map((s) => s.id));
      const revQ = accepts.map((s) => s.id);
      while (revQ.length > 0) {
        const cur = revQ.shift()!;
        for (const t of machine.transitions) {
          if (t.to === cur && !coReachable.has(t.from)) {
            coReachable.add(t.from);
            revQ.push(t.from);
          }
        }
      }

      const deadStates = machine.states.filter(
        (s) => reachable.has(s.id) && !coReachable.has(s.id)
      );
      if (deadStates.length > 0) {
        const names = deadStates.map((s) => s.label).join(', ');
        warnings.push(
          `Dead state${deadStates.length === 1 ? '' : 's'} (cannot reach any accepting state): ${names}.`
        );
      }
    }
  }

  return warnings;
}

/**
 * Extract alphabet (excluding epsilon).
 */
export function getAlphabet(machine: AutomatonMachine): string[] {
  const set = new Set<string>();
  for (const t of machine.transitions) {
    for (const s of t.symbols) {
      if (!isEpsilonSymbol(s)) {
        set.add(s);
      }
    }
  }
  return Array.from(set).sort();
}

/**
 * Convert eNFA -> NFA by eliminating epsilon transitions and pruning unreachable states.
 */
export function convertEnfaToNfa(machine: AutomatonMachine): AutomatonMachine {
  const alphabet = getAlphabet(machine);
  const initial = machine.states.find((s) => s.isInitial) ?? machine.states[0];
  if (!initial) return machine;

  // Pre-index epsilon and symbol transitions
  const epsAdj = new Map<string, string[]>();
  const symAdj = new Map<string, Map<string, string[]>>();
  for (const t of machine.transitions) {
    for (const sym of t.symbols) {
      if (isEpsilonSymbol(sym)) {
        let list = epsAdj.get(t.from);
        if (!list) {
          list = [];
          epsAdj.set(t.from, list);
        }
        list.push(t.to);
      } else {
        let bySym = symAdj.get(t.from);
        if (!bySym) {
          bySym = new Map();
          symAdj.set(t.from, bySym);
        }
        let list = bySym.get(sym);
        if (!list) {
          list = [];
          bySym.set(sym, list);
        }
        list.push(t.to);
      }
    }
  }

  const closureCache = new Map<string, string[]>();
  const getClosure = (sid: string): string[] => {
    const cached = closureCache.get(sid);
    if (cached) return cached;
    const visited = new Set<string>([sid]);
    const q = [sid];
    while (q.length > 0) {
      const cur = q.shift()!;
      const nexts = epsAdj.get(cur);
      if (nexts) {
        for (const n of nexts) {
          if (!visited.has(n)) {
            visited.add(n);
            q.push(n);
          }
        }
      }
    }
    const res = Array.from(visited);
    closureCache.set(sid, res);
    return res;
  };

  // Classic direct ε-elimination: a state only needs outgoing symbol edges from its ε-closure
  // to immediate symbol targets (not expanding trailing ε-closures onto every redundant state),
  // and any state whose ε-closure reaches an accept state becomes accepting.
  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const reachable = new Set<string>([initial.id]);
  const bfs = [initial.id];
  const edgeMap = new Map<string, Set<string>>();

  while (bfs.length > 0) {
    const sid = bfs.shift()!;
    const closure = getClosure(sid);
    for (const sym of alphabet) {
      const targets = new Set<string>();
      for (const cid of closure) {
        const nexts = symAdj.get(cid)?.get(sym);
        if (nexts) {
          for (const tgt of nexts) targets.add(tgt);
        }
      }
      for (const target of targets) {
        const key = `${sid}=>${target}`;
        let syms = edgeMap.get(key);
        if (!syms) {
          syms = new Set();
          edgeMap.set(key, syms);
        }
        syms.add(sym);
        if (!reachable.has(target)) {
          reachable.add(target);
          bfs.push(target);
        }
      }
    }
  }

  // Relabel reachable states cleanly as q0, q1, ...
  const orderedIds = [initial.id, ...Array.from(reachable).filter((id) => id !== initial.id)];
  const oldToNew = new Map<string, string>();
  const newStates: StateNode[] = orderedIds.map((oldId, idx) => {
    const newId = `q${idx}`;
    oldToNew.set(oldId, newId);
    const closure = getClosure(oldId);
    return {
      id: newId,
      label: newId,
      x: 0,
      y: 0,
      isInitial: oldId === initial.id,
      isAccept: closure.some((cid) => acceptSet.has(cid)),
    };
  });

  const newTransitions: TransitionEdge[] = [];
  let idx = 1;
  edgeMap.forEach((syms, key) => {
    const [fromOld, toOld] = key.split('=>');
    const from = oldToNew.get(fromOld);
    const to = oldToNew.get(toOld);
    if (!from || !to) return;
    newTransitions.push({
      id: `t_${idx++}`,
      from,
      to,
      symbols: Array.from(syms).sort(),
    });
  });

  return autoLayoutMachine({
    ...machine,
    id: `machine_${Date.now()}`,
    name: `${machine.name} (NFA)`,
    type: 'NFA',
    states: newStates,
    transitions: newTransitions,
  });
}

/**
 * Convert NFA / eNFA -> DFA using Subset Construction (indexed for fast compilation of large regexes).
 */
export function convertNfaToDfa(machine: AutomatonMachine): AutomatonMachine {
  const alphabet = getAlphabet(machine);
  const initials = machine.states.filter((s) => s.isInitial);
  const startIds = initials.length > 0 ? initials.map((s) => s.id) : machine.states[0] ? [machine.states[0].id] : [];
  if (startIds.length === 0) return machine;

  // Pre-index epsilon and symbol transitions for O(1) lookup
  const epsAdj = new Map<string, string[]>();
  const symAdj = new Map<string, Map<string, string[]>>();
  for (const t of machine.transitions) {
    for (const sym of t.symbols) {
      if (isEpsilonSymbol(sym)) {
        let list = epsAdj.get(t.from);
        if (!list) {
          list = [];
          epsAdj.set(t.from, list);
        }
        list.push(t.to);
      } else {
        let bySym = symAdj.get(t.from);
        if (!bySym) {
          bySym = new Map();
          symAdj.set(t.from, bySym);
        }
        let list = bySym.get(sym);
        if (!list) {
          list = [];
          bySym.set(sym, list);
        }
        list.push(t.to);
      }
    }
  }

  const closureCache = new Map<string, string[]>();
  const singleClosure = (sid: string): string[] => {
    const cached = closureCache.get(sid);
    if (cached) return cached;
    const visited = new Set<string>([sid]);
    const q = [sid];
    while (q.length > 0) {
      const cur = q.shift()!;
      const nexts = epsAdj.get(cur);
      if (nexts) {
        for (const n of nexts) {
          if (!visited.has(n)) {
            visited.add(n);
            q.push(n);
          }
        }
      }
    }
    const res = Array.from(visited);
    closureCache.set(sid, res);
    return res;
  };

  const setClosure = (ids: Iterable<string>): string[] => {
    const out = new Set<string>();
    for (const id of ids) {
      for (const c of singleClosure(id)) out.add(c);
    }
    return Array.from(out).sort();
  };

  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const startClosure = setClosure(startIds);

  const keyOf = (ids: string[]) => ids.join('\u001F');
  const subsetToId = new Map<string, string>();
  const dfaStates: StateNode[] = [];
  const dfaEdgeMap = new Map<string, Set<string>>();

  const startKey = keyOf(startClosure);
  subsetToId.set(startKey, 'q0');
  dfaStates.push({
    id: 'q0',
    label: 'q0',
    x: 0,
    y: 0,
    isInitial: true,
    isAccept: startClosure.some((id) => acceptSet.has(id)),
  });

  const queue: string[][] = [startClosure];
  let qHead = 0;
  let stateCounter = 1;
  const MAX_STATES = 4096;

  while (qHead < queue.length) {
    const currentSet = queue[qHead++];
    const fromId = subsetToId.get(keyOf(currentSet))!;

    for (const sym of alphabet) {
      const moveSet = new Set<string>();
      for (const sid of currentSet) {
        const targets = symAdj.get(sid)?.get(sym);
        if (targets) {
          for (const tgt of targets) moveSet.add(tgt);
        }
      }
      if (moveSet.size === 0) continue;

      const nextSet = setClosure(moveSet);
      const nextKey = keyOf(nextSet);

      if (!subsetToId.has(nextKey)) {
        if (dfaStates.length >= MAX_STATES) {
          throw new Error(
            `Determinization exceeded ${MAX_STATES} states. Try compiling as NFA or ε-NFA, or simplify the expression.`
          );
        }
        const newId = `q${stateCounter++}`;
        subsetToId.set(nextKey, newId);
        dfaStates.push({
          id: newId,
          label: newId,
          x: 0,
          y: 0,
          isInitial: false,
          isAccept: nextSet.some((id) => acceptSet.has(id)),
        });
        queue.push(nextSet);
      }

      const toId = subsetToId.get(nextKey)!;
      const edgeKey = `${fromId}=>${toId}`;
      let syms = dfaEdgeMap.get(edgeKey);
      if (!syms) {
        syms = new Set();
        dfaEdgeMap.set(edgeKey, syms);
      }
      syms.add(sym);
    }
  }

  const dfaTransitions: TransitionEdge[] = [];
  let tIdx = 1;
  dfaEdgeMap.forEach((syms, key) => {
    const [from, to] = key.split('=>');
    dfaTransitions.push({
      id: `t_${tIdx++}`,
      from,
      to,
      symbols: Array.from(syms).sort(),
    });
  });

  return autoLayoutMachine({
    ...machine,
    id: `machine_${Date.now()}`,
    name: `${machine.name} (DFA)`,
    type: 'DFA',
    states: dfaStates,
    transitions: dfaTransitions,
  });
}

/**
 * Minimize a DFA via partition refinement (removes unreachable states & merges equivalent states).
 */
export function minimizeDfa(machine: AutomatonMachine): AutomatonMachine {
  const base = machine.type === 'DFA' ? machine : convertNfaToDfa(machine);
  const alphabet = getAlphabet(base);
  const initial = base.states.find((s) => s.isInitial);
  if (!initial) return base;

  // 1. Reachable states via BFS
  const reachable = new Set<string>([initial.id]);
  const q = [initial.id];
  while (q.length > 0) {
    const cur = q.shift()!;
    for (const t of base.transitions) {
      if (t.from === cur && !reachable.has(t.to)) {
        reachable.add(t.to);
        q.push(t.to);
      }
    }
  }

  const states = base.states.filter((s) => reachable.has(s.id));
  const transLookup = new Map<string, string>();
  for (const t of base.transitions) {
    if (reachable.has(t.from) && reachable.has(t.to)) {
      for (const sym of t.symbols) {
        if (!isEpsilonSymbol(sym)) {
          transLookup.set(`${t.from}|${sym}`, t.to);
        }
      }
    }
  }

  // 2. Partition refinement (include a virtual trap state so partial transitions & explicit dead traps merge cleanly)
  const VIRTUAL_DEAD = '__VIRTUAL_DEAD__';
  const accepting = states.filter((s) => s.isAccept).map((s) => s.id);
  const nonAccepting = [...states.filter((s) => !s.isAccept).map((s) => s.id), VIRTUAL_DEAD];
  let partitions: string[][] = [];
  if (accepting.length > 0) partitions.push(accepting);
  if (nonAccepting.length > 0) partitions.push(nonAccepting);

  const getGroupIndex = (stateId: string | undefined, parts: string[][]) => {
    const resolved = stateId ?? VIRTUAL_DEAD;
    return parts.findIndex((g) => g.includes(resolved));
  };

  let changed = true;
  while (changed) {
    changed = false;
    const nextPartitions: string[][] = [];
    for (const group of partitions) {
      if (group.length <= 1) {
        nextPartitions.push(group);
        continue;
      }
      const buckets = new Map<string, string[]>();
      for (const sid of group) {
        const signature = alphabet
          .map((sym) =>
            getGroupIndex(sid === VIRTUAL_DEAD ? VIRTUAL_DEAD : transLookup.get(`${sid}|${sym}`), partitions)
          )
          .join(',');
        if (!buckets.has(signature)) buckets.set(signature, []);
        buckets.get(signature)!.push(sid);
      }
      if (buckets.size > 1) changed = true;
      buckets.forEach((b) => nextPartitions.push(b));
    }
    partitions = nextPartitions;
  }

  // Strip the synthetic virtual dead marker from partitions (keeping real dead states only if they are initial or merged with real states)
  partitions = partitions
    .map((g) => g.filter((id) => id !== VIRTUAL_DEAD))
    .filter((g) => g.length > 0);

  // Ensure initial state's group is q0
  const initGroupIdx = partitions.findIndex((g) => g.includes(initial.id));
  if (initGroupIdx > 0) {
    const [initGroup] = partitions.splice(initGroupIdx, 1);
    partitions.unshift(initGroup);
  }

  const oldToNew = new Map<string, string>();
  const minStates: StateNode[] = partitions.map((group, i) => {
    const newId = `q${i}`;
    group.forEach((oldId) => oldToNew.set(oldId, newId));
    const rep = states.find((s) => s.id === group[0])!;
    return {
      id: newId,
      label: newId,
      x: 0,
      y: 0,
      isInitial: group.includes(initial.id),
      isAccept: rep.isAccept,
    };
  });

  const edgeMap = new Map<string, Set<string>>();
  for (let i = 0; i < partitions.length; i++) {
    const repId = partitions[i][0];
    const fromId = `q${i}`;
    for (const sym of alphabet) {
      const targetOld = transLookup.get(`${repId}|${sym}`);
      if (!targetOld) continue;
      const toId = oldToNew.get(targetOld)!;
      const key = `${fromId}=>${toId}`;
      if (!edgeMap.has(key)) edgeMap.set(key, new Set());
      edgeMap.get(key)!.add(sym);
    }
  }

  const minTransitions: TransitionEdge[] = [];
  let idx = 1;
  edgeMap.forEach((syms, key) => {
    const [from, to] = key.split('=>');
    minTransitions.push({
      id: `t_${idx++}`,
      from,
      to,
      symbols: Array.from(syms).sort(),
    });
  });

  return autoLayoutMachine({
    ...base,
    id: `machine_${Date.now()}`,
    name: base.name.includes('(Min)') ? base.name : `${base.name} (Min)`,
    type: 'DFA',
    states: minStates,
    transitions: minTransitions,
  });
}

/**
 * Sugiyama-style organic left-to-right layered graph layout:
 * 1. DFS cycle-breaking identifies forward edges vs back edges
 * 2. Topological rank assignment spreads forward edges left-to-right (eliminating vertical box-stacks)
 * 3. Multi-pass barycenter ordering minimizes edge crossings
 * 4. Smooth neighbor-aligned Y placement with gentle spacing produces a flowing, readable diagram
 */
export function autoLayoutMachine(machine: AutomatonMachine): AutomatonMachine {
  const n = machine.states.length;
  if (n === 0) return machine;
  if (n === 1) {
    return {
      ...machine,
      states: [{ ...machine.states[0], x: 480, y: 290 }],
    };
  }

  const initial = machine.states.find((s) => s.isInitial) ?? machine.states[0];
  const stateIds = machine.states.map((s) => s.id);
  const idSet = new Set(stateIds);

  // Build adjacency ignoring self-loops
  const outAdj = new Map<string, string[]>();
  const inAdj = new Map<string, string[]>();
  for (const id of stateIds) {
    outAdj.set(id, []);
    inAdj.set(id, []);
  }
  for (const t of machine.transitions) {
    if (t.from === t.to || !idSet.has(t.from) || !idSet.has(t.to)) continue;
    if (!outAdj.get(t.from)!.includes(t.to)) outAdj.get(t.from)!.push(t.to);
    if (!inAdj.get(t.to)!.includes(t.from)) inAdj.get(t.to)!.push(t.from);
  }

  // 1. BFS distance from initial for stable ordering & reachability
  const bfsDist = new Map<string, number>();
  const bfsQ: string[] = [initial.id];
  bfsDist.set(initial.id, 0);
  while (bfsQ.length > 0) {
    const cur = bfsQ.shift()!;
    const d = bfsDist.get(cur)!;
    for (const nxt of outAdj.get(cur)!) {
      if (!bfsDist.has(nxt)) {
        bfsDist.set(nxt, d + 1);
        bfsQ.push(nxt);
      }
    }
  }
  const maxBfs = Math.max(0, ...Array.from(bfsDist.values()));
  for (const id of stateIds) {
    if (!bfsDist.has(id)) bfsDist.set(id, maxBfs + 1);
  }

  // 2. Break cycles via DFS from initial to extract a clean forward DAG
  const visited = new Set<string>();
  const onStack = new Set<string>();
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  for (const id of stateIds) {
    dagOut.set(id, []);
    dagIn.set(id, []);
  }

  const dfs = (u: string) => {
    visited.add(u);
    onStack.add(u);
    // Prefer visiting closer-to-accept or higher-BFS neighbors in stable order
    const neighbors = [...outAdj.get(u)!].sort((a, b) => (bfsDist.get(a)! - bfsDist.get(b)!));
    for (const v of neighbors) {
      if (onStack.has(v)) continue; // back-edge breaks cycle
      dagOut.get(u)!.push(v);
      dagIn.get(v)!.push(u);
      if (!visited.has(v)) dfs(v);
    }
    onStack.delete(u);
  };
  dfs(initial.id);
  for (const id of stateIds) {
    if (!visited.has(id)) dfs(id);
  }

  // 3. Assign horizontal ranks using topological longest-path (prevents same-column vertical stacks!)
  const rank = new Map<string, number>();
  const inDeg = new Map<string, number>();
  for (const id of stateIds) {
    rank.set(id, 0);
    inDeg.set(id, dagIn.get(id)!.length);
  }

  const topoQ: string[] = stateIds.filter((id) => inDeg.get(id) === 0);
  // Ensure initial is processed first
  topoQ.sort((a, b) => (a === initial.id ? -1 : b === initial.id ? 1 : 0));

  while (topoQ.length > 0) {
    const u = topoQ.shift()!;
    const ru = rank.get(u)!;
    for (const v of dagOut.get(u)!) {
      if (ru + 1 > rank.get(v)!) {
        rank.set(v, ru + 1);
      }
      const nextDeg = inDeg.get(v)! - 1;
      inDeg.set(v, nextDeg);
      if (nextDeg === 0) topoQ.push(v);
    }
  }

  // Compact ranks cleanly: pull nodes slightly left toward their parents if there's slack,
  // while keeping initial at 0 and accepting sink states at the rightmost rank
  const acceptIds = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const maxRank = Math.max(0, ...Array.from(rank.values()));
  for (const id of acceptIds) {
    // If an accept state has no outgoing edges to other states, anchor it cleanly on the right
    if (outAdj.get(id)!.length === 0 && id !== initial.id) {
      rank.set(id, maxRank);
    }
  }

  // Group into columns by rank
  const layerMap = new Map<number, string[]>();
  for (const id of stateIds) {
    const r = rank.get(id)!;
    if (!layerMap.has(r)) layerMap.set(r, []);
    layerMap.get(r)!.push(id);
  }
  const sortedRanks = Array.from(layerMap.keys()).sort((a, b) => a - b);
  const layers: string[][] = sortedRanks.map((r) => layerMap.get(r)!);

  // 4. Barycenter crossing minimization (8 forward & backward sweeps)
  const orderIndex = new Map<string, number>();
  const refreshOrder = () => {
    layers.forEach((col) => col.forEach((id, idx) => orderIndex.set(id, idx)));
  };
  refreshOrder();

  for (let pass = 0; pass < 8; pass++) {
    // Left-to-right sweep using predecessors
    for (let c = 1; c < layers.length; c++) {
      const col = layers[c];
      const bary = new Map<string, number>();
      for (const id of col) {
        const preds = inAdj.get(id)!.filter((p) => (rank.get(p) ?? 0) < sortedRanks[c]);
        if (preds.length > 0) {
          const avg = preds.reduce((sum, p) => sum + (orderIndex.get(p) ?? 0), 0) / preds.length;
          bary.set(id, avg);
        } else {
          bary.set(id, orderIndex.get(id) ?? 0);
        }
      }
      col.sort((a, b) => bary.get(a)! - bary.get(b)!);
      refreshOrder();
    }
    // Right-to-left sweep using successors
    for (let c = layers.length - 2; c >= 0; c--) {
      const col = layers[c];
      const bary = new Map<string, number>();
      for (const id of col) {
        const succs = outAdj.get(id)!.filter((s) => (rank.get(s) ?? 0) > sortedRanks[c]);
        if (succs.length > 0) {
          const avg = succs.reduce((sum, s) => sum + (orderIndex.get(s) ?? 0), 0) / succs.length;
          bary.set(id, avg);
        } else {
          bary.set(id, orderIndex.get(id) ?? 0);
        }
      }
      col.sort((a, b) => bary.get(a)! - bary.get(b)!);
      refreshOrder();
    }
  }

  // 5. Organic coordinate assignment: smooth horizontal flow + neighbor-centered vertical placement
  const numCols = layers.length;
  const colSpacing = numCols > 14 ? 128 : numCols > 8 ? 148 : numCols > 4 ? 175 : 205;
  const rowSpacing = n > 16 ? 102 : 132;
  const totalWidth = Math.max(0, numCols - 1) * colSpacing;
  const startX = 480 - totalWidth / 2;
  const centerY = 300;

  const yPos = new Map<string, number>();
  const xPos = new Map<string, number>();

  // Initial symmetric Y placement per column
  layers.forEach((col, cIdx) => {
    const colH = Math.max(0, col.length - 1) * rowSpacing;
    const topY = centerY - colH / 2;
    col.forEach((id, rIdx) => {
      // Subtle organic horizontal micro-offset when multiple states share a column
      const staggerX = col.length > 2 ? (rIdx % 2 === 0 ? -10 : 10) : 0;
      xPos.set(id, Math.round(startX + cIdx * colSpacing + staggerX));
      yPos.set(id, topY + rIdx * rowSpacing);
    });
  });

  // Relax Y positions toward connected neighbor averages while enforcing minimum vertical gap
  const minGap = n > 16 ? 88 : 108;
  for (let iter = 0; iter < 6; iter++) {
    for (let c = 0; c < layers.length; c++) {
      const col = layers[c];
      const desired = col.map((id) => {
        const neighbors = [
          ...inAdj.get(id)!.filter((p) => (rank.get(p) ?? 0) !== sortedRanks[c]),
          ...outAdj.get(id)!.filter((s) => (rank.get(s) ?? 0) !== sortedRanks[c]),
        ];
        if (neighbors.length === 0) return yPos.get(id)!;
        const avg = neighbors.reduce((s, nb) => s + yPos.get(nb)!, 0) / neighbors.length;
        return yPos.get(id)! * 0.35 + avg * 0.65;
      });

      // Enforce top-down minGap
      for (let i = 1; i < desired.length; i++) {
        if (desired[i] < desired[i - 1] + minGap) {
          desired[i] = desired[i - 1] + minGap;
        }
      }
      // Re-center column around desired mean while keeping ordering intact
      const meanOld = col.reduce((s, id) => s + yPos.get(id)!, 0) / col.length;
      const meanNew = desired.reduce((s, v) => s + v, 0) / desired.length;
      const shift = (meanOld - meanNew) * 0.4;
      col.forEach((id, i) => yPos.set(id, desired[i] + shift));
    }
  }

  // Re-center vertically around centerY
  const allYs = Array.from(yPos.values());
  const midY = (Math.min(...allYs) + Math.max(...allYs)) / 2;
  const dy = centerY - midY;

  return {
    ...machine,
    states: machine.states.map((s) => ({
      ...s,
      x: Math.round(xPos.get(s.id) ?? s.x),
      y: Math.round((yPos.get(s.id) ?? s.y) + dy),
    })),
  };
}

/**
 * Find a shortest accepted string for a finite automaton via BFS.
 */
export function findShortestAcceptedString(machine: AutomatonMachine): string | null {
  if (machine.type === 'PDA' || machine.type === 'TM' || isTransducerType(machine.type)) return null;
  const initial = machine.states.find((s) => s.isInitial);
  if (!initial) return null;

  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const startClosure = computeEpsilonClosure([initial.id], machine.transitions).states;
  const visited = new Set<string>(startClosure.map((id) => `${id}|0`));
  const queue: { id: string; word: string }[] = startClosure.map((id) => ({ id, word: '' }));

  // Prefer a non-empty accepted string if available, falling back to empty string
  const emptyAccepted = startClosure.some((id) => acceptSet.has(id));

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.word.length > 0 && acceptSet.has(cur.id)) {
      return cur.word;
    }
    if (cur.word.length >= 40) continue;

    for (const t of machine.transitions) {
      if (t.from !== cur.id) continue;
      for (const sym of t.symbols) {
        const isEps = isEpsilonSymbol(sym);
        const nextWord = isEps ? cur.word : cur.word + sym;
        const visitKey = `${t.to}|${nextWord.length === 0 ? '0' : '1'}`;
        if (!visited.has(visitKey)) {
          visited.add(visitKey);
          if (isEps) {
            queue.unshift({ id: t.to, word: nextWord });
          } else {
            queue.push({ id: t.to, word: nextWord });
          }
        }
      }
    }
  }

  return emptyAccepted ? '' : null;
}
