import { AutomatonMachine, StateNode, TransitionEdge } from './types';
import {
  autoLayoutMachine,
  convertNfaToDfa,
  EPSILON,
  getAlphabet,
  isEpsilonSymbol,
  minimizeDfa,
} from './automataEngine';

export type BinaryLanguageOp = 'union' | 'intersection' | 'difference' | 'symdiff';

export interface EquivalenceReport {
  equivalent: boolean;
  counterexample: string | null;
  acceptedByFirst: boolean;
  acceptedBySecond: boolean;
  firstSubsetOfSecond: boolean;
  secondSubsetOfFirst: boolean;
  alphabet: string[];
}

export interface LanguageProperties {
  alphabet: string[];
  isEmpty: boolean;
  isUniversal: boolean;
  isInfinite: boolean;
  shortestAccepted: string | null;
  shortestRejected: string | null;
}

export function isRegularFiniteAutomaton(type: AutomatonMachine['type']): boolean {
  return type === 'DFA' || type === 'NFA' || type === 'eNFA';
}

function isStrictlyDeterministic(machine: AutomatonMachine): boolean {
  if (machine.type !== 'DFA') return false;
  if (machine.states.filter((s) => s.isInitial).length !== 1) return false;
  for (const s of machine.states) {
    const seen = new Set<string>();
    for (const t of machine.transitions) {
      if (t.from !== s.id) continue;
      for (const sym of t.symbols) {
        if (isEpsilonSymbol(sym) || seen.has(sym)) return false;
        seen.add(sym);
      }
    }
  }
  return true;
}

/**
 * Determinize (if needed) and totalize a finite automaton over `alphabet` by adding
 * an explicit dead/sink state whenever any (state, symbol) transition is missing.
 */
export function completeDfa(
  machine: AutomatonMachine,
  extraAlphabet: string[] = []
): {
  machine: AutomatonMachine;
  alphabet: string[];
  startId: string;
  acceptSet: Set<string>;
  delta: Map<string, Map<string, string>>;
} {
  const baseDfa = isStrictlyDeterministic(machine) ? machine : convertNfaToDfa(machine);
  const alphaSet = new Set<string>([...getAlphabet(baseDfa), ...extraAlphabet]);
  const alphabet = Array.from(alphaSet).sort();

  const states: StateNode[] = baseDfa.states.map((s) => ({ ...s }));
  const transitions: TransitionEdge[] = baseDfa.transitions.map((t) => ({
    ...t,
    symbols: [...t.symbols],
  }));

  if (states.length === 0) {
    states.push({ id: 'q0', label: 'q0', x: 200, y: 260, isInitial: true, isAccept: false });
  }
  const startState = states.find((s) => s.isInitial) ?? states[0];

  const delta = new Map<string, Map<string, string>>();
  for (const s of states) delta.set(s.id, new Map());
  for (const t of transitions) {
    const row = delta.get(t.from);
    if (!row) continue;
    for (const sym of t.symbols) {
      if (!isEpsilonSymbol(sym) && !row.has(sym)) {
        row.set(sym, t.to);
      }
    }
  }

  let deadId: string | null = null;
  const ensureDead = (): string => {
    if (deadId) return deadId;
    const usedLabels = new Set(states.map((s) => s.label));
    let label = 'q_dead';
    let idx = 1;
    while (usedLabels.has(label)) label = `q_dead${idx++}`;
    deadId = `dead_${Date.now()}`;
    states.push({
      id: deadId,
      label,
      x: 420,
      y: 380,
      isInitial: false,
      isAccept: false,
    });
    const deadRow = new Map<string, string>();
    for (const sym of alphabet) deadRow.set(sym, deadId);
    delta.set(deadId, deadRow);
    if (alphabet.length > 0) {
      transitions.push({
        id: `t_dead_self`,
        from: deadId,
        to: deadId,
        symbols: [...alphabet],
      });
    }
    return deadId;
  };

  let eid = transitions.length + 1;
  for (const s of [...states]) {
    const row = delta.get(s.id)!;
    const missing: string[] = [];
    for (const sym of alphabet) {
      if (!row.has(sym)) missing.push(sym);
    }
    if (missing.length > 0) {
      const target = ensureDead();
      for (const sym of missing) row.set(sym, target);
      transitions.push({
        id: `t_comp_${eid++}`,
        from: s.id,
        to: target,
        symbols: missing,
      });
    }
  }

  const acceptSet = new Set(states.filter((s) => s.isAccept).map((s) => s.id));
  return {
    machine: {
      ...baseDfa,
      type: 'DFA',
      states,
      transitions,
    },
    alphabet,
    startId: startState.id,
    acceptSet,
    delta,
  };
}

/**
 * Complement of a regular language: L̄ = Σ* \ L (totalizes over Σ before flipping accept states).
 */
export function complementDfa(
  machine: AutomatonMachine,
  extraAlphabet: string[] = []
): AutomatonMachine {
  const { machine: total } = completeDfa(machine, extraAlphabet);
  const flipped: AutomatonMachine = {
    ...total,
    id: `comp_${Date.now()}`,
    name: `¬(${machine.name})`,
    description: `Complement of "${machine.name}" over alphabet {${getAlphabet(total).join(', ')}}.`,
    regex: undefined,
    states: total.states.map((s) => ({ ...s, isAccept: !s.isAccept })),
  };
  return autoLayoutMachine(minimizeDfa(flipped));
}

let revUniqueSeq = 0;

/**
 * Reversal of a regular automaton: Lᴿ = { wᴿ | w ∈ L }.
 */
export function reverseAutomaton(machine: AutomatonMachine): AutomatonMachine {
  const initials = machine.states.filter((s) => s.isInitial);
  const accepts = machine.states.filter((s) => s.isAccept);
  const startId = `rev_start_${Date.now()}_${++revUniqueSeq}`;

  const states: StateNode[] = [
    { id: startId, label: 'q_rev', x: 140, y: 260, isInitial: true, isAccept: false },
    ...machine.states.map((s) => ({
      ...s,
      isInitial: false,
      isAccept: initials.some((init) => init.id === s.id),
    })),
  ];

  const transitions: TransitionEdge[] = [
    ...accepts.map((acc, idx) => ({
      id: `rev_eps_${idx + 1}`,
      from: startId,
      to: acc.id,
      symbols: [EPSILON],
    })),
    ...machine.transitions.map((t, idx) => ({
      id: `rev_e_${idx + 1}`,
      from: t.to,
      to: t.from,
      symbols: [...t.symbols],
    })),
  ];

  return autoLayoutMachine({
    id: `rev_${Date.now()}`,
    name: `(${machine.name})ᴿ`,
    type: 'eNFA',
    description: `Reversal of "${machine.name}".`,
    defaultInput: machine.defaultInput.split('').reverse().join(''),
    states,
    transitions,
  });
}

/**
 * Product construction for Union, Intersection, Difference, and Symmetric Difference of two regular automata.
 */
export function productDfa(
  m1: AutomatonMachine,
  m2: AutomatonMachine,
  op: BinaryLanguageOp
): AutomatonMachine {
  const sharedAlpha = Array.from(new Set([...getAlphabet(m1), ...getAlphabet(m2)])).sort();
  const d1 = completeDfa(m1, sharedAlpha);
  const d2 = completeDfa(m2, sharedAlpha);

  const pairToId = new Map<string, string>();
  const states: StateNode[] = [];
  const rawEdges: { from: string; to: string; sym: string }[] = [];
  const queue: [string, string][] = [];

  const isPairAccept = (s1: string, s2: string): boolean => {
    const a1 = d1.acceptSet.has(s1);
    const a2 = d2.acceptSet.has(s2);
    if (op === 'union') return a1 || a2;
    if (op === 'intersection') return a1 && a2;
    if (op === 'difference') return a1 && !a2;
    return a1 !== a2;
  };

  const getOrCreate = (s1: string, s2: string): string => {
    const key = `${s1}||${s2}`;
    const existing = pairToId.get(key);
    if (existing) return existing;
    const id = `p${states.length}`;
    pairToId.set(key, id);
    states.push({
      id,
      label: `q${states.length}`,
      x: 200,
      y: 260,
      isInitial: states.length === 0,
      isAccept: isPairAccept(s1, s2),
    });
    queue.push([s1, s2]);
    return id;
  };

  getOrCreate(d1.startId, d2.startId);

  const MAX_PRODUCT_STATES = 4096;
  while (queue.length > 0) {
    const [s1, s2] = queue.shift()!;
    const fromId = pairToId.get(`${s1}||${s2}`)!;
    const r1 = d1.delta.get(s1)!;
    const r2 = d2.delta.get(s2)!;

    for (const sym of sharedAlpha) {
      const n1 = r1.get(sym)!;
      const n2 = r2.get(sym)!;
      if (states.length >= MAX_PRODUCT_STATES && !pairToId.has(`${n1}||${n2}`)) {
        throw new Error('Product automaton exceeds 4,096 states.');
      }
      const toId = getOrCreate(n1, n2);
      rawEdges.push({ from: fromId, to: toId, sym });
    }
  }

  // Merge parallel edges
  const merged = new Map<string, TransitionEdge>();
  let eid = 1;
  for (const e of rawEdges) {
    const key = `${e.from}->${e.to}`;
    const ex = merged.get(key);
    if (ex) {
      if (!ex.symbols.includes(e.sym)) ex.symbols.push(e.sym);
    } else {
      merged.set(key, { id: `pe_${eid++}`, from: e.from, to: e.to, symbols: [e.sym] });
    }
  }

  const opSymbol: Record<BinaryLanguageOp, string> = {
    union: '∪',
    intersection: '∩',
    difference: '\\',
    symdiff: 'Δ',
  };

  const productMachine: AutomatonMachine = {
    id: `prod_${Date.now()}`,
    name: `${m1.name} ${opSymbol[op]} ${m2.name}`,
    type: 'DFA',
    description: `Product construction (${op}) of "${m1.name}" and "${m2.name}".`,
    defaultInput: m1.defaultInput,
    states,
    transitions: Array.from(merged.values()),
  };

  return autoLayoutMachine(minimizeDfa(productMachine));
}

/**
 * Exact formal language equivalence & inclusion checker via BFS on the product of totalized DFAs.
 * Returns the lexicographically shortest counterexample string whenever L(M1) !== L(M2).
 */
export function checkLanguageEquivalence(
  m1: AutomatonMachine,
  m2: AutomatonMachine
): EquivalenceReport {
  const alphabet = Array.from(new Set([...getAlphabet(m1), ...getAlphabet(m2)])).sort();
  const d1 = completeDfa(m1, alphabet);
  const d2 = completeDfa(m2, alphabet);

  const visited = new Set<string>();
  const startKey = `${d1.startId}||${d2.startId}`;
  visited.add(startKey);

  const queue: { s1: string; s2: string; word: string }[] = [
    { s1: d1.startId, s2: d2.startId, word: '' },
  ];

  let counterexample: string | null = null;
  let acceptedByFirst = false;
  let acceptedBySecond = false;
  let firstSubsetOfSecond = true;
  let secondSubsetOfFirst = true;

  while (queue.length > 0) {
    const { s1, s2, word } = queue.shift()!;
    const a1 = d1.acceptSet.has(s1);
    const a2 = d2.acceptSet.has(s2);

    if (a1 && !a2) firstSubsetOfSecond = false;
    if (!a1 && a2) secondSubsetOfFirst = false;

    if (a1 !== a2 && counterexample === null) {
      counterexample = word;
      acceptedByFirst = a1;
      acceptedBySecond = a2;
    }

    if (counterexample !== null && !firstSubsetOfSecond && !secondSubsetOfFirst) {
      break;
    }

    const r1 = d1.delta.get(s1)!;
    const r2 = d2.delta.get(s2)!;
    for (const sym of alphabet) {
      const n1 = r1.get(sym)!;
      const n2 = r2.get(sym)!;
      const key = `${n1}||${n2}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ s1: n1, s2: n2, word: word + sym });
      }
    }
  }

  return {
    equivalent: counterexample === null,
    counterexample,
    acceptedByFirst,
    acceptedBySecond,
    firstSubsetOfSecond,
    secondSubsetOfFirst,
    alphabet,
  };
}

/**
 * Analyze emptiness, universality, finiteness/infiniteness, and shortest accepted/rejected witness strings.
 */
export function analyzeLanguageProperties(machine: AutomatonMachine): LanguageProperties {
  const { alphabet, startId, acceptSet, delta, machine: total } = completeDfa(machine);

  // BFS from startId to find reachable states + shortest accepted & shortest rejected strings
  const reachable = new Set<string>([startId]);
  const queue: { id: string; word: string }[] = [{ id: startId, word: '' }];
  let shortestAccepted: string | null = null;
  let shortestRejected: string | null = null;

  while (queue.length > 0) {
    const { id, word } = queue.shift()!;
    const isAcc = acceptSet.has(id);
    if (isAcc && shortestAccepted === null) shortestAccepted = word;
    if (!isAcc && shortestRejected === null) shortestRejected = word;

    const row = delta.get(id)!;
    for (const sym of alphabet) {
      const next = row.get(sym)!;
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push({ id: next, word: word + sym });
      }
    }
  }

  // Co-reachability (states that can reach an accepting state)
  const revAdj = new Map<string, string[]>();
  for (const s of total.states) revAdj.set(s.id, []);
  for (const [fromId, row] of delta.entries()) {
    for (const toId of row.values()) {
      revAdj.get(toId)?.push(fromId);
    }
  }

  const coReachable = new Set<string>(acceptSet);
  const revQueue = Array.from(acceptSet);
  while (revQueue.length > 0) {
    const curr = revQueue.shift()!;
    for (const prev of revAdj.get(curr) ?? []) {
      if (!coReachable.has(prev)) {
        coReachable.add(prev);
        revQueue.push(prev);
      }
    }
  }

  // Language is infinite iff there is a directed cycle within (reachable ∩ coReachable)
  const live = new Set<string>(Array.from(reachable).filter((id) => coReachable.has(id)));
  const color = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  let hasCycle = false;

  const dfs = (u: string) => {
    if (hasCycle) return;
    color.set(u, 1);
    const row = delta.get(u);
    if (row) {
      for (const v of row.values()) {
        if (!live.has(v)) continue;
        const c = color.get(v) ?? 0;
        if (c === 1) {
          hasCycle = true;
          return;
        }
        if (c === 0) dfs(v);
      }
    }
    color.set(u, 2);
  };

  for (const u of live) {
    if ((color.get(u) ?? 0) === 0) dfs(u);
    if (hasCycle) break;
  }

  return {
    alphabet,
    isEmpty: shortestAccepted === null,
    isUniversal: shortestRejected === null,
    isInfinite: hasCycle,
    shortestAccepted,
    shortestRejected,
  };
}

// --- Algebraic Regex Simplification Helpers for GNFA State Elimination ---

interface ReExpr {
  text: string;
  /** Precedence: 1 = union (+), 2 = concat, 3 = star (*), 4 = atom */
  prec: 1 | 2 | 3 | 4;
}

const RE_EPS: ReExpr = { text: EPSILON, prec: 4 };

function wrap(e: ReExpr, minPrec: number): string {
  return e.prec < minPrec ? `(${e.text})` : e.text;
}

function splitTopUnion(e: ReExpr): string[] {
  if (e.prec > 1) return [e.text];
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < e.text.length; i++) {
    const ch = e.text[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === '+' && depth === 0) {
      parts.push(e.text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(e.text.slice(start));
  return parts;
}

function isWholeStar(part: string): boolean {
  if (!part.endsWith('*') || part.length < 2) return false;
  const base = part.slice(0, -1);
  if (base.length === 1 && base !== '(' && base !== ')') return true;
  if (base.startsWith('(') && base.endsWith(')')) {
    let depth = 0;
    for (let i = 0; i < base.length; i++) {
      if (base[i] === '(') depth++;
      else if (base[i] === ')') depth--;
      if (depth === 0 && i < base.length - 1) return false;
    }
    return depth === 0;
  }
  return false;
}

function reUnion(a: ReExpr | null, b: ReExpr | null): ReExpr | null {
  if (!a) return b;
  if (!b) return a;
  if (a.text === b.text) return a;
  const set = new Set<string>([...splitTopUnion(a), ...splitTopUnion(b)]);
  // Simplify ε + R* = R* only when a top-level union member is strictly a whole Kleene star
  if (set.has(EPSILON) && set.size > 1) {
    const hasStar = Array.from(set).some(isWholeStar);
    if (hasStar) set.delete(EPSILON);
  }
  const list = Array.from(set);
  if (list.length === 1) {
    const only = list[0];
    const prec: ReExpr['prec'] =
      only === a.text ? a.prec : only === b.text ? b.prec : isWholeStar(only) ? 3 : 2;
    return { text: only, prec };
  }
  return { text: list.join('+'), prec: 1 };
}

function reConcat(a: ReExpr | null, b: ReExpr | null): ReExpr | null {
  if (!a || !b) return null;
  if (a.text === EPSILON) return b;
  if (b.text === EPSILON) return a;
  return { text: `${wrap(a, 2)}${wrap(b, 2)}`, prec: 2 };
}

function reStar(a: ReExpr | null): ReExpr {
  if (!a || a.text === EPSILON) return RE_EPS;
  if (a.prec === 3) return a; // (R*)* = R*
  if (a.prec === 1) {
    const parts = splitTopUnion(a).filter((p) => p !== EPSILON);
    if (parts.length === 0) return RE_EPS;
    if (parts.length === 1) {
      const only = parts[0];
      if (isWholeStar(only)) return { text: only, prec: 3 };
      const isAtom = only.length === 1 || isWholeStar(`${only}*`);
      return { text: isAtom ? `${only}*` : `(${only})*`, prec: 3 };
    }
    return { text: `(${parts.join('+')})*`, prec: 3 };
  }
  return { text: `${wrap(a, 4)}*`, prec: 3 };
}

/**
 * Extract an equivalent regular expression from any DFA / NFA / ε-NFA via GNFA State Elimination.
 * Minimizes the DFA first and eliminates interior states in min-(inDegree × outDegree) heuristic order.
 */
export function dfaToRegex(machine: AutomatonMachine): {
  regex: string;
  isEmptyLanguage: boolean;
} {
  const minimized = minimizeDfa(machine);
  const props = analyzeLanguageProperties(minimized);
  if (props.isEmpty) {
    return { regex: '∅', isEmptyLanguage: true };
  }

  const n = minimized.states.length;
  const idxById = new Map<string, number>();
  minimized.states.forEach((s, i) => idxById.set(s.id, i));

  // Matrix indices: 0..n-1 = DFA states, S = n (new start), A = n+1 (new accept)
  const S = n;
  const A = n + 1;
  const size = n + 2;
  const R: (ReExpr | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );

  for (const s of minimized.states) {
    const i = idxById.get(s.id)!;
    if (s.isInitial) R[S][i] = RE_EPS;
    if (s.isAccept) R[i][A] = RE_EPS;
  }

  for (const t of minimized.transitions) {
    const u = idxById.get(t.from);
    const v = idxById.get(t.to);
    if (u === undefined || v === undefined) continue;
    for (const sym of t.symbols) {
      const atom: ReExpr = isEpsilonSymbol(sym) ? RE_EPS : { text: sym, prec: 4 };
      R[u][v] = reUnion(R[u][v], atom);
    }
  }

  const remaining = new Set<number>(Array.from({ length: n }, (_, i) => i));

  while (remaining.size > 0) {
    // Pick interior state k with minimal (inDegree * outDegree) to minimize regex blowup
    let bestK = -1;
    let bestScore = Infinity;
    for (const k of remaining) {
      let inDeg = R[S][k] ? 1 : 0;
      let outDeg = R[k][A] ? 1 : 0;
      for (const other of remaining) {
        if (other === k) continue;
        if (R[other][k]) inDeg++;
        if (R[k][other]) outDeg++;
      }
      const selfPenalty = R[k][k] ? 1 : 0;
      const score = inDeg * outDeg + selfPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestK = k;
      }
    }

    const k = bestK;
    const loopStar = R[k][k] ? reStar(R[k][k]) : null;
    const activeNodes = [S, A, ...Array.from(remaining).filter((x) => x !== k)];

    for (const i of activeNodes) {
      if (i === A || !R[i][k]) continue;
      for (const j of activeNodes) {
        if (j === S || !R[k][j]) continue;
        const throughK = loopStar
          ? reConcat(reConcat(R[i][k], loopStar), R[k][j])
          : reConcat(R[i][k], R[k][j]);
        R[i][j] = reUnion(R[i][j], throughK);
      }
    }

    for (let x = 0; x < size; x++) {
      R[x][k] = null;
      R[k][x] = null;
    }
    remaining.delete(k);
  }

  const finalExpr = R[S][A];
  if (!finalExpr) {
    return { regex: '∅', isEmptyLanguage: true };
  }
  return { regex: finalExpr.text, isEmptyLanguage: false };
}
