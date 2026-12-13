import {
  AutomatonMachine,
  SimulationStep,
  TMTapeRule,
  TMTapeSnapshot,
  TransitionEdge,
} from './types';

export const BLANK = '␣';
export const DEFAULT_TM_MAX_STEPS = 1000;
const SNAPSHOT_HALF_WINDOW = 6; // 13 cells centered on each tape head

export function normalizeTmSymbol(raw: string, blank = BLANK): string {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '_' || trimmed === BLANK || trimmed === '□') {
    return blank;
  }
  return trimmed;
}

export function getEdgeTmRules(edge: TransitionEdge, tapeCount: number, blank = BLANK): TMTapeRule[] {
  if (edge.tmRules && edge.tmRules.length > 0) {
    const out: TMTapeRule[] = [];
    for (let i = 0; i < tapeCount; i++) {
      const r = edge.tmRules[i];
      out.push(
        r
          ? {
              read: normalizeTmSymbol(r.read, blank),
              write: normalizeTmSymbol(r.write, blank),
              move: r.move === 'L' || r.move === 'S' ? r.move : 'R',
            }
          : { read: blank, write: blank, move: 'S' }
      );
    }
    return out;
  }
  // Fallback if an edge was created without tmRules yet
  const sym = edge.symbols[0] ? normalizeTmSymbol(edge.symbols[0], blank) : blank;
  return Array.from({ length: tapeCount }, (_, i) =>
    i === 0 ? { read: sym, write: sym, move: 'R' } : { read: blank, write: blank, move: 'S' }
  );
}

function buildTapeSnapshot(tape: Map<number, string>, head: number, blank: string): TMTapeSnapshot {
  const cells: { index: number; symbol: string }[] = [];
  for (let idx = head - SNAPSHOT_HALF_WINDOW; idx <= head + SNAPSHOT_HALF_WINDOW; idx++) {
    cells.push({ index: idx, symbol: tape.get(idx) ?? blank });
  }
  return { cells, head };
}

function canonicalConfigKey(
  stateId: string,
  tapes: Map<number, string>[],
  heads: number[]
): string {
  const parts = tapes.map((tape, ti) => {
    const entries = Array.from(tape.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([i, v]) => `${i}:${v}`)
      .join(',');
    return `${heads[ti]}[${entries}]`;
  });
  return `${stateId}|${parts.join('||')}`;
}

/**
 * Extract the contiguous non-blank contents of a tape (default Tape 0) from a sparse map.
 */
export function extractTapeString(tape: Map<number, string>, blank = BLANK): string {
  if (tape.size === 0) return '';
  let minIdx = Infinity;
  let maxIdx = -Infinity;
  for (const idx of tape.keys()) {
    if (idx < minIdx) minIdx = idx;
    if (idx > maxIdx) maxIdx = idx;
  }
  let out = '';
  for (let i = minIdx; i <= maxIdx; i++) {
    out += tape.get(i) ?? blank;
  }
  return out;
}

/**
 * Simulate a 1-tape, 2-tape, or 3-tape deterministic Turing Machine step-by-step
 * with unbounded bidirectional sparse tapes, exact cycle detection, and a configurable step guard.
 */
export function simulateTuringMachine(
  machine: AutomatonMachine,
  rawInput: string,
  maxSteps = DEFAULT_TM_MAX_STEPS
): SimulationStep[] {
  const blank = machine.blankSymbol || BLANK;
  const tapeCount = machine.tapeCount ?? 1;
  const initialStates = machine.states.filter((s) => s.isInitial);

  if (initialStates.length === 0) {
    return [
      {
        stepIndex: 0,
        symbolRead: null,
        consumedSymbol: null,
        activeStateIds: [],
        activeTransitionIds: [],
        status: 'rejected',
        haltedReason: 'no-transition',
        message: 'No initial state defined.',
      },
    ];
  }

  const startState = initialStates[0];
  const stateById = new Map(machine.states.map((s) => [s.id, s]));

  // Initialize k sparse infinite tapes
  const tapes: Map<number, string>[] = Array.from({ length: tapeCount }, () => new Map());
  const heads: number[] = Array.from({ length: tapeCount }, () => 0);

  const cleanedInput = rawInput.trim();
  for (let i = 0; i < cleanedInput.length; i++) {
    const ch = cleanedInput[i];
    if (ch !== blank && ch !== '_' && ch !== ' ') {
      tapes[0].set(i, ch);
    }
  }

  const makeSnapshots = () => tapes.map((t, i) => buildTapeSnapshot(t, heads[i], blank));
  const steps: SimulationStep[] = [];

  if (startState.isAccept || startState.isReject) {
    const acc = Boolean(startState.isAccept);
    steps.push({
      stepIndex: 0,
      symbolRead: null,
      consumedSymbol: null,
      activeStateIds: [startState.id],
      activeTransitionIds: [],
      tapes: makeSnapshots(),
      outputSoFar: extractTapeString(tapes[0], blank),
      status: acc ? 'accepted' : 'rejected',
      haltedReason: acc ? 'accept' : 'reject',
      message: acc
        ? `Accepted immediately in ${startState.label}.`
        : `Rejected immediately in ${startState.label}.`,
    });
    return steps;
  }

  steps.push({
    stepIndex: 0,
    symbolRead: null,
    consumedSymbol: null,
    activeStateIds: [startState.id],
    activeTransitionIds: [],
    tapes: makeSnapshots(),
    outputSoFar: extractTapeString(tapes[0], blank),
    status: 'ready',
    message: `Ready · ${tapeCount}-Tape TM (${cleanedInput.length} symbol${cleanedInput.length === 1 ? '' : 's'})`,
    note: `Start ${startState.label} · head@0`,
  });

  const visited = new Set<string>([canonicalConfigKey(startState.id, tapes, heads)]);
  let currentState = startState;

  for (let step = 1; step <= maxSteps; step++) {
    const underHeads = tapes.map((t, ti) => t.get(heads[ti]) ?? blank);

    // Find deterministic matching transition (prefer exact matches over '*' wildcards)
    const outgoing = machine.transitions.filter((e) => e.from === currentState.id);
    let bestEdge: TransitionEdge | null = null;
    let bestRules: TMTapeRule[] | null = null;
    let bestWildcardCount = Infinity;

    for (const edge of outgoing) {
      const rules = getEdgeTmRules(edge, tapeCount, blank);
      let matched = true;
      let wildcards = 0;
      for (let ti = 0; ti < tapeCount; ti++) {
        if (rules[ti].read === '*') {
          wildcards++;
        } else if (rules[ti].read !== underHeads[ti]) {
          matched = false;
          break;
        }
      }
      if (matched && wildcards < bestWildcardCount) {
        bestEdge = edge;
        bestRules = rules;
        bestWildcardCount = wildcards;
        if (wildcards === 0) break;
      }
    }

    if (!bestEdge || !bestRules) {
      steps.push({
        stepIndex: step,
        symbolRead: underHeads.join('|'),
        consumedSymbol: underHeads[0],
        activeStateIds: [currentState.id],
        activeTransitionIds: [],
        tapes: makeSnapshots(),
        outputSoFar: extractTapeString(tapes[0], blank),
        status: 'rejected',
        haltedReason: 'no-transition',
        message: `Halted — no transition from ${currentState.label} on [${underHeads.join(', ')}].`,
        note: `δ(${currentState.label}, ${underHeads.join(',')}) = undefined`,
      });
      return steps;
    }

    const nextState = stateById.get(bestEdge.to);
    if (!nextState) {
      steps.push({
        stepIndex: step,
        symbolRead: underHeads[0],
        consumedSymbol: underHeads[0],
        activeStateIds: [currentState.id],
        activeTransitionIds: [],
        tapes: makeSnapshots(),
        outputSoFar: extractTapeString(tapes[0], blank),
        status: 'rejected',
        haltedReason: 'no-transition',
        message: 'Halted — target state missing.',
      });
      return steps;
    }

    // Apply tape writes and head moves
    const ruleSummary: string[] = [];
    for (let ti = 0; ti < tapeCount; ti++) {
      const r = bestRules[ti];
      const written = r.write === '*' ? underHeads[ti] : r.write;
      if (written === blank) {
        tapes[ti].delete(heads[ti]);
      } else {
        tapes[ti].set(heads[ti], written);
      }
      if (r.move === 'L') heads[ti] -= 1;
      else if (r.move === 'R') heads[ti] += 1;
      ruleSummary.push(`${underHeads[ti]}→${written},${r.move}`);
    }

    const tapeOut = extractTapeString(tapes[0], blank);
    const snaps = makeSnapshots();

    if (nextState.isAccept) {
      steps.push({
        stepIndex: step,
        symbolRead: underHeads[0],
        consumedSymbol: ruleSummary[0],
        activeStateIds: [nextState.id],
        activeTransitionIds: [bestEdge.id],
        tapes: snaps,
        outputSoFar: tapeOut,
        status: 'accepted',
        haltedReason: 'accept',
        message: `Accepted in ${nextState.label} after ${step} steps · Tape "${tapeOut || blank}"`,
        note: `${currentState.label} → ${nextState.label} (${ruleSummary.join(' | ')})`,
      });
      return steps;
    }

    if (nextState.isReject) {
      steps.push({
        stepIndex: step,
        symbolRead: underHeads[0],
        consumedSymbol: ruleSummary[0],
        activeStateIds: [nextState.id],
        activeTransitionIds: [bestEdge.id],
        tapes: snaps,
        outputSoFar: tapeOut,
        status: 'rejected',
        haltedReason: 'reject',
        message: `Rejected in ${nextState.label} after ${step} steps.`,
        note: `${currentState.label} → ${nextState.label} (${ruleSummary.join(' | ')})`,
      });
      return steps;
    }

    const configKey = canonicalConfigKey(nextState.id, tapes, heads);
    if (visited.has(configKey)) {
      steps.push({
        stepIndex: step,
        symbolRead: underHeads[0],
        consumedSymbol: ruleSummary[0],
        activeStateIds: [nextState.id],
        activeTransitionIds: [bestEdge.id],
        tapes: snaps,
        outputSoFar: tapeOut,
        status: 'rejected',
        haltedReason: 'cycle',
        message: `Infinite loop detected at step ${step} (repeated configuration).`,
        note: `Loop detected at ${nextState.label}`,
      });
      return steps;
    }
    visited.add(configKey);

    const hitLimit = step === maxSteps;
    steps.push({
      stepIndex: step,
      symbolRead: underHeads[0],
      consumedSymbol: ruleSummary[0],
      activeStateIds: [nextState.id],
      activeTransitionIds: [bestEdge.id],
      tapes: snaps,
      outputSoFar: tapeOut,
      status: hitLimit ? 'halted' : 'running',
      ...(hitLimit ? { haltedReason: 'step-limit' as const } : {}),
      message: hitLimit
        ? `Step limit (${maxSteps}) reached — possible non-halting computation.`
        : `${currentState.label} → ${nextState.label} (${ruleSummary.join(' | ')})`,
      note: `${currentState.label} → ${nextState.label} · ${ruleSummary.join(' | ')}`,
    });

    currentState = nextState;
  }

  return steps;
}

export function validateTuringMachineStructure(machine: AutomatonMachine): string[] {
  const warnings: string[] = [];
  const blank = machine.blankSymbol || BLANK;
  const tapeCount = machine.tapeCount ?? 1;

  const initials = machine.states.filter((s) => s.isInitial);
  if (initials.length === 0) warnings.push('No initial state is set.');
  else if (initials.length > 1) warnings.push('Multiple initial states detected.');

  if (machine.states.filter((s) => s.isAccept).length === 0) {
    warnings.push('No accepting halt state is set.');
  }

  for (const s of machine.states) {
    if (s.isAccept && s.isReject) {
      warnings.push(`State ${s.label} cannot be both Accept and Reject.`);
    }
    const seenKeys = new Set<string>();
    for (const e of machine.transitions.filter((t) => t.from === s.id)) {
      const rules = getEdgeTmRules(e, tapeCount, blank);
      const key = rules.map((r) => r.read).join('|');
      if (seenKeys.has(key)) {
        warnings.push(`State ${s.label} has duplicate TM transition reading [${key}].`);
      }
      seenKeys.add(key);
    }
  }

  return warnings;
}
