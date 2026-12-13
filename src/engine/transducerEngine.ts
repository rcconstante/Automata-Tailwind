import {
  AutomatonMachine,
  SimulationStep,
  StateNode,
  TransitionEdge,
} from './types';
import { EPSILON, isEpsilonSymbol } from './automataEngine';

export function isTransducerType(type: AutomatonMachine['type']): type is 'Mealy' | 'Moore' {
  return type === 'Mealy' || type === 'Moore';
}

/**
 * Simulate a deterministic Mealy or Moore finite-state transducer step by step.
 * - Moore: output λ(q) is emitted upon entering each state (including q0 at step 0).
 * - Mealy: output λ(q, a) is emitted along each fired transition.
 */
export function simulateTransducer(
  machine: AutomatonMachine,
  rawInput: string
): SimulationStep[] {
  const input = rawInput.trim();
  const symbols = input.length === 0 ? [] : input.split('');
  const initialStates = machine.states.filter((s) => s.isInitial);

  if (initialStates.length === 0) {
    return [
      {
        stepIndex: 0,
        symbolRead: null,
        consumedSymbol: null,
        activeStateIds: [],
        activeTransitionIds: [],
        outputProduced: '',
        outputSoFar: '',
        status: 'rejected',
        message: 'No initial state defined.',
      },
    ];
  }

  const startState = initialStates[0];
  const isMoore = machine.type === 'Moore';
  const rawInitialOut = isMoore ? (startState.output ?? '') : '';
  const initialOutput = isEpsilonSymbol(rawInitialOut) ? '' : rawInitialOut;
  const steps: SimulationStep[] = [];

  if (symbols.length === 0) {
    steps.push({
      stepIndex: 0,
      symbolRead: null,
      consumedSymbol: null,
      activeStateIds: [startState.id],
      activeTransitionIds: [],
      outputProduced: initialOutput,
      outputSoFar: initialOutput,
      status: 'accepted',
      message: isMoore
        ? `Done · λ(${startState.label}) = "${initialOutput || EPSILON}"`
        : 'Done · Empty input → output ""',
      note: isMoore
        ? `λ(${startState.label}) = ${initialOutput || EPSILON}`
        : 'Empty input → ε',
    });
    return steps;
  }

  steps.push({
    stepIndex: 0,
    symbolRead: null,
    consumedSymbol: null,
    activeStateIds: [startState.id],
    activeTransitionIds: [],
    outputProduced: initialOutput,
    outputSoFar: initialOutput,
    status: 'ready',
    message: isMoore
      ? `Ready · Initial λ(${startState.label}) = "${initialOutput || EPSILON}"`
      : `Ready · ${symbols.length} symbol${symbols.length === 1 ? '' : 's'}`,
    note: isMoore ? `Start ${startState.label} / ${initialOutput || EPSILON}` : `Start ${startState.label}`,
  });

  let currentState: StateNode = startState;
  let outputSoFar = initialOutput;

  for (let i = 0; i < symbols.length; i++) {
    const ch = symbols[i];
    const matching = machine.transitions.find(
      (t) => t.from === currentState.id && t.symbols.includes(ch)
    );

    if (!matching) {
      steps.push({
        stepIndex: i + 1,
        symbolRead: ch,
        consumedSymbol: ch,
        activeStateIds: [],
        activeTransitionIds: [],
        outputProduced: '',
        outputSoFar,
        status: 'rejected',
        haltedReason: 'no-transition',
        message: `Halted — no transition from ${currentState.label} on '${ch}'.`,
        note: `δ(${currentState.label}, ${ch}) = undefined`,
      });
      return steps;
    }

    const nextState = machine.states.find((s) => s.id === matching.to);
    if (!nextState) {
      steps.push({
        stepIndex: i + 1,
        symbolRead: ch,
        consumedSymbol: ch,
        activeStateIds: [],
        activeTransitionIds: [],
        outputProduced: '',
        outputSoFar,
        status: 'rejected',
        haltedReason: 'no-transition',
        message: 'Halted — target state missing.',
      });
      return steps;
    }

    const emitted = isMoore ? (nextState.output ?? '') : (matching.output ?? '');
    const cleanEmitted = isEpsilonSymbol(emitted) ? '' : emitted;
    outputSoFar += cleanEmitted;

    const isLast = i === symbols.length - 1;
    const tokenDisplay = isMoore ? ch : `${ch}/${cleanEmitted || EPSILON}`;

    steps.push({
      stepIndex: i + 1,
      symbolRead: ch,
      consumedSymbol: tokenDisplay,
      activeStateIds: [nextState.id],
      activeTransitionIds: [matching.id],
      outputProduced: cleanEmitted,
      outputSoFar,
      status: isLast ? 'accepted' : 'running',
      message: isLast
        ? `Output "${outputSoFar || EPSILON}"`
        : isMoore
        ? `${currentState.label} --${ch}--> ${nextState.label} · emit "${cleanEmitted || EPSILON}"`
        : `${currentState.label} --${ch}/${cleanEmitted || EPSILON}--> ${nextState.label}`,
      note: isMoore
        ? `δ(${currentState.label}, ${ch}) → ${nextState.label} · λ = ${cleanEmitted || EPSILON}`
        : `δ(${currentState.label}, ${ch}) → ${nextState.label} / ${cleanEmitted || EPSILON}`,
    });

    currentState = nextState;
  }

  return steps;
}

/**
 * Validate Mealy / Moore structural completeness and determinism.
 */
export function validateTransducerStructure(machine: AutomatonMachine): string[] {
  const warnings: string[] = [];
  const initials = machine.states.filter((s) => s.isInitial);
  if (initials.length === 0) {
    warnings.push('No initial state is set.');
  } else if (initials.length > 1) {
    warnings.push('Multiple initial states detected.');
  }

  const alphabet = new Set<string>();
  for (const t of machine.transitions) {
    for (const sym of t.symbols) {
      if (!isEpsilonSymbol(sym)) alphabet.add(sym);
    }
  }

  for (const s of machine.states) {
    if (machine.type === 'Moore' && (s.output === undefined || s.output.trim() === '')) {
      warnings.push(`State ${s.label} has no Moore output symbol set.`);
    }

    const seen = new Set<string>();
    const outgoing = machine.transitions.filter((e) => e.from === s.id);
    for (const t of outgoing) {
      if (machine.type === 'Mealy' && (t.output === undefined || t.output.trim() === '')) {
        warnings.push(`Transition from ${s.label} on '${t.symbols.join(',')}' has no Mealy output.`);
      }
      for (const sym of t.symbols) {
        if (isEpsilonSymbol(sym)) {
          warnings.push(`State ${s.label} has an ε-transition (invalid in ${machine.type} machines).`);
        } else if (seen.has(sym)) {
          warnings.push(`State ${s.label} has duplicate transitions on '${sym}' (nondeterministic).`);
        }
        seen.add(sym);
      }
    }

    for (const sym of alphabet) {
      if (!seen.has(sym)) {
        warnings.push(`State ${s.label} is missing a transition on '${sym}'.`);
      }
    }
  }

  return warnings;
}

/**
 * Convert a Moore machine into an equivalent Mealy machine.
 * For every non-empty string w, out_moore(w) === λ_moore(q0) + out_mealy(w).
 */
export function convertMooreToMealy(moore: AutomatonMachine): AutomatonMachine {
  const outputByStateId = new Map<string, string>();
  for (const s of moore.states) {
    const raw = s.output ?? '';
    outputByStateId.set(s.id, isEpsilonSymbol(raw) ? EPSILON : raw.trim());
  }

  const states: StateNode[] = moore.states.map((s) => ({
    id: s.id,
    label: s.label,
    x: s.x,
    y: s.y,
    isInitial: s.isInitial,
    isAccept: false,
  }));

  const transitions: TransitionEdge[] = moore.transitions.map((t, idx) => ({
    id: `mealy_e_${idx + 1}`,
    from: t.from,
    to: t.to,
    symbols: [...t.symbols],
    output: outputByStateId.get(t.to) ?? EPSILON,
  }));

  return {
    id: `mealy_${Date.now()}`,
    name: `${moore.name} (Mealy)`,
    type: 'Mealy',
    description: `Equivalent Mealy machine converted from Moore "${moore.name}".`,
    defaultInput: moore.defaultInput,
    states,
    transitions,
  };
}

/**
 * Convert a Mealy machine into an output-equivalent Moore machine via state splitting.
 * Every reachable pair (state, incomingOutput) becomes a Moore state emitting `incomingOutput`.
 * The initial copy (q0, ε) emits empty output so out_moore(w) === out_mealy(w) for all w ∈ Σ*.
 */
export function convertMealyToMoore(mealy: AutomatonMachine): AutomatonMachine {
  const initial = mealy.states.find((s) => s.isInitial) ?? mealy.states[0];
  if (!initial) {
    return { ...mealy, type: 'Moore' };
  }

  const stateById = new Map(mealy.states.map((s) => [s.id, s]));

  // Build deterministic lookup: fromId -> symbol -> { toId, output }
  const transMap = new Map<string, { sym: string; to: string; out: string }[]>();
  for (const t of mealy.transitions) {
    const rawOut = t.output ?? '';
    const out = isEpsilonSymbol(rawOut) ? '' : rawOut.trim();
    const list = transMap.get(t.from) ?? [];
    for (const sym of t.symbols) {
      if (isEpsilonSymbol(sym)) continue;
      list.push({ sym, to: t.to, out });
    }
    transMap.set(t.from, list);
  }

  interface MoorePair {
    origId: string;
    out: string;
    newId: string;
  }

  const pairMap = new Map<string, MoorePair>();
  const queue: MoorePair[] = [];

  const getOrCreate = (origId: string, out: string): MoorePair => {
    const key = `${origId}::${out}`;
    const existing = pairMap.get(key);
    if (existing) return existing;
    const orig = stateById.get(origId);
    const baseLabel = orig?.label ?? origId;
    const newId = `moore_${pairMap.size}`;
    const pair: MoorePair = { origId, out, newId };
    pairMap.set(key, pair);
    queue.push(pair);
    void baseLabel;
    return pair;
  };

  // Start state emits ε (empty) so output string matches Mealy identically for every input w
  const startPair = getOrCreate(initial.id, '');
  const edgesRaw: { from: string; to: string; sym: string }[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const outgoing = transMap.get(curr.origId) ?? [];
    for (const tr of outgoing) {
      const targetPair = getOrCreate(tr.to, tr.out);
      edgesRaw.push({ from: curr.newId, to: targetPair.newId, sym: tr.sym });
    }
  }

  // Count how many copies each original state spawned so labels stay clean
  const copiesPerOrig = new Map<string, number>();
  for (const p of pairMap.values()) {
    copiesPerOrig.set(p.origId, (copiesPerOrig.get(p.origId) ?? 0) + 1);
  }

  const copyIdxByOrig = new Map<string, number>();
  const states: StateNode[] = [];
  for (const p of pairMap.values()) {
    const orig = stateById.get(p.origId);
    const baseLabel = orig?.label ?? p.origId;
    const totalCopies = copiesPerOrig.get(p.origId) ?? 1;
    const multi = totalCopies > 1;
    const copyIndex = copyIdxByOrig.get(p.origId) ?? 0;
    copyIdxByOrig.set(p.origId, copyIndex + 1);
    const offsetY = multi ? (copyIndex - (totalCopies - 1) / 2) * 110 : 0;
    const suffix = p.out === '' ? '₀' : `_${p.out}`;
    states.push({
      id: p.newId,
      label: multi ? `${baseLabel}${suffix}` : baseLabel,
      x: orig?.x ?? 200,
      y: Math.round((orig?.y ?? 260) + offsetY),
      isInitial: p.newId === startPair.newId,
      isAccept: false,
      output: p.out === '' ? EPSILON : p.out,
    });
  }

  // Merge parallel edges with same (from, to)
  const merged = new Map<string, TransitionEdge>();
  let eid = 1;
  for (const e of edgesRaw) {
    const key = `${e.from}->${e.to}`;
    const existing = merged.get(key);
    if (existing) {
      if (!existing.symbols.includes(e.sym)) existing.symbols.push(e.sym);
    } else {
      merged.set(key, {
        id: `moore_e_${eid++}`,
        from: e.from,
        to: e.to,
        symbols: [e.sym],
      });
    }
  }

  return {
    id: `moore_${Date.now()}`,
    name: `${mealy.name} (Moore)`,
    type: 'Moore',
    description: `Output-equivalent Moore machine converted from Mealy "${mealy.name}".`,
    defaultInput: mealy.defaultInput,
    states,
    transitions: Array.from(merged.values()),
  };
}
