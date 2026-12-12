import {
  AutomatonMachine,
  BatchTestResult,
  SimulationStep,
  StateNode,
  TransitionEdge,
} from './types';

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
  const MAX_ITERATIONS = 1500;

  while (queue.length > 0 && iterations < MAX_ITERATIONS) {
    iterations++;
    const cfg = queue.shift()!;
    const key = `${cfg.stateId}|${cfg.index}|${cfg.stack.join('')}`;
    if (visited.has(key)) continue;
    visited.add(key);

    if (cfg.index > bestConfig.index || (cfg.index === bestConfig.index && cfg.trace.length > bestConfig.trace.length)) {
      bestConfig = cfg;
    }

    if (cfg.index === symbols.length && acceptSet.has(cfg.stateId)) {
      acceptingConfig = cfg;
      break;
    }

    if (cfg.trace.length > symbols.length + 25) continue;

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
          for (let k = pushSym.length - 1; k >= 0; k--) {
            nextStack.push(pushSym[k]);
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
  inputs: { input: string; expected?: boolean }[]
): BatchTestResult[] {
  return inputs.map(({ input, expected }) => {
    const steps = simulateMachine(machine, input);
    const last = steps[steps.length - 1];
    const finalLabels = last.activeStateIds.map(
      (id) => machine.states.find((s) => s.id === id)?.label ?? id
    );
    return {
      input,
      accepted: last.status === 'accepted',
      stepsCount: Math.max(0, steps.length - 1),
      finalStates: finalLabels,
      expected,
    };
  });
}

/**
 * Validate structural properties of a machine.
 */
export function validateMachineStructure(machine: AutomatonMachine): string[] {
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
  const initial = machine.states.find((s) => s.isInitial) ?? machine.states[0];
  if (!initial) return machine;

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
  const startClosure = setClosure([initial.id]);

  const keyOf = (ids: string[]) => ids.join(',');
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

  // 2. Partition refinement
  const accepting = states.filter((s) => s.isAccept).map((s) => s.id);
  const nonAccepting = states.filter((s) => !s.isAccept).map((s) => s.id);
  let partitions: string[][] = [];
  if (accepting.length > 0) partitions.push(accepting);
  if (nonAccepting.length > 0) partitions.push(nonAccepting);

  const getGroupIndex = (stateId: string | undefined, parts: string[][]) => {
    if (!stateId) return -1;
    return parts.findIndex((g) => g.includes(stateId));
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
          .map((sym) => getGroupIndex(transLookup.get(`${sid}|${sym}`), partitions))
          .join(',');
        if (!buckets.has(signature)) buckets.set(signature, []);
        buckets.get(signature)!.push(sid);
      }
      if (buckets.size > 1) changed = true;
      buckets.forEach((b) => nextPartitions.push(b));
    }
    partitions = nextPartitions;
  }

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
 * Clean BFS layered graph auto-layout for crisp visual presentation.
 */
export function autoLayoutMachine(machine: AutomatonMachine): AutomatonMachine {
  if (machine.states.length === 0) return machine;

  const initial = machine.states.find((s) => s.isInitial) ?? machine.states[0];
  const levelMap = new Map<string, number>();
  const queue: string[] = [initial.id];
  levelMap.set(initial.id, 0);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curLvl = levelMap.get(cur)!;
    for (const t of machine.transitions) {
      if (t.from === cur && !levelMap.has(t.to)) {
        levelMap.set(t.to, curLvl + 1);
        queue.push(t.to);
      }
    }
  }

  // Assign any disconnected states to a trailing layer
  const maxLvl = Math.max(0, ...Array.from(levelMap.values()));
  for (const s of machine.states) {
    if (!levelMap.has(s.id)) {
      levelMap.set(s.id, maxLvl + 1);
    }
  }

  const layers = new Map<number, StateNode[]>();
  for (const s of machine.states) {
    const lvl = levelMap.get(s.id)!;
    if (!layers.has(lvl)) layers.set(lvl, []);
    layers.get(lvl)!.push(s);
  }

  const sortedLevels = Array.from(layers.keys()).sort((a, b) => a - b);
  const colSpacing = sortedLevels.length > 10 ? 150 : sortedLevels.length > 5 ? 165 : 195;
  const rowSpacing = machine.states.length > 14 ? 135 : 155;
  const totalWidth = Math.max(0, sortedLevels.length - 1) * colSpacing;
  const startX = 480 - totalWidth / 2;
  const centerY = 300;

  const posMap = new Map<string, { x: number; y: number }>();

  sortedLevels.forEach((lvl, colIdx) => {
    const nodes = layers.get(lvl)!;
    const totalHeight = Math.max(0, nodes.length - 1) * rowSpacing;
    const startY = centerY - totalHeight / 2;
    nodes.forEach((node, rowIdx) => {
      posMap.set(node.id, {
        x: Math.round(startX + colIdx * colSpacing),
        y: Math.round(startY + rowIdx * rowSpacing),
      });
    });
  });

  return {
    ...machine,
    states: machine.states.map((s) => {
      const pos = posMap.get(s.id);
      return pos ? { ...s, x: pos.x, y: pos.y } : s;
    }),
  };
}

/**
 * Find a shortest accepted string for a finite automaton via BFS.
 */
export function findShortestAcceptedString(machine: AutomatonMachine): string | null {
  if (machine.type === 'PDA') return null;
  const initial = machine.states.find((s) => s.isInitial);
  if (!initial) return null;

  const acceptSet = new Set(machine.states.filter((s) => s.isAccept).map((s) => s.id));
  const visited = new Set<string>([initial.id]);
  const queue: { id: string; word: string }[] = [{ id: initial.id, word: '' }];

  // Prefer a non-empty accepted string if available, falling back to empty string
  let emptyAccepted = acceptSet.has(initial.id);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.word.length > 0 && acceptSet.has(cur.id)) {
      return cur.word;
    }
    if (cur.word.length >= 40) continue;

    for (const t of machine.transitions) {
      if (t.from !== cur.id) continue;
      for (const sym of t.symbols) {
        const nextWord = isEpsilonSymbol(sym) ? cur.word : cur.word + sym;
        const visitKey = `${t.to}|${nextWord.length === 0 ? '0' : '1'}`;
        if (!visited.has(visitKey)) {
          visited.add(visitKey);
          queue.push({ id: t.to, word: nextWord });
        }
      }
    }
  }

  return emptyAccepted ? '' : null;
}
