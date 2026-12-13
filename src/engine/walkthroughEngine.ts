import { AutomatonMachine, StateNode, TransitionEdge } from './types';
import {
  autoLayoutMachine,
  computeEpsilonClosure,
  convertNfaToDfa,
  EPSILON,
  getAlphabet,
  isEpsilonSymbol,
} from './automataEngine';
import { isRegularFiniteAutomaton } from './languageOpsEngine';

export type WalkthroughKind = 'thompson' | 'subset' | 'minimize';

export interface SubsetTableRow {
  dfaLabel: string;
  nfaLabels: string[];
  transitions: Record<string, string>;
  isInitial: boolean;
  isAccept: boolean;
  isCurrent?: boolean;
  isNew?: boolean;
}

export interface PartitionGroupInfo {
  groupIndex: number;
  label: string;
  stateLabels: string[];
  isAccept: boolean;
  isHighlighted?: boolean;
}

export interface WalkthroughFrame {
  stepIndex: number;
  title: string;
  explanation: string;
  machine: AutomatonMachine;
  highlightStateIds: string[];
  highlightEdgeIds: string[];
  /** Thompson only: active sub-expression highlight inside regex */
  regexHighlight?: { regex: string; start: number; end: number };
  /** Subset construction only: live subset table rows */
  subsetTable?: { alphabet: string[]; rows: SubsetTableRow[]; activeSymbol?: string };
  /** Minimization only: partition groups + stateId -> color bucket index */
  partitions?: {
    groups: PartitionGroupInfo[];
    stateGroupMap: Record<string, number>;
    splitSymbol?: string;
  };
}

export interface WalkthroughSession {
  kind: WalkthroughKind;
  title: string;
  subtitle: string;
  frames: WalkthroughFrame[];
  finalMachine: AutomatonMachine;
}

// ============================================================================
// 1. THOMPSON'S CONSTRUCTION WALKTHROUGH (Regex -> ε-NFA)
// ============================================================================

type SpanNode =
  | { kind: 'empty'; start: number; end: number }
  | { kind: 'char'; value: string; start: number; end: number }
  | { kind: 'concat'; left: SpanNode; right: SpanNode; start: number; end: number }
  | { kind: 'union'; left: SpanNode; right: SpanNode; start: number; end: number }
  | { kind: 'star'; expr: SpanNode; start: number; end: number }
  | { kind: 'optional'; expr: SpanNode; start: number; end: number };

class SpanRegexParser {
  private input: string;
  private pos = 0;

  constructor(raw: string) {
    this.input = raw.replace(/\s+/g, '');
  }

  parse(): SpanNode {
    if (!this.input) throw new Error('Regular expression cannot be empty.');
    const ast = this.parseUnion();
    if (this.pos < this.input.length) {
      throw new Error(`Unexpected character '${this.input[this.pos]}' at position ${this.pos + 1}.`);
    }
    return ast;
  }

  private peek(): string | null {
    return this.pos < this.input.length ? this.input[this.pos] : null;
  }

  private parseUnion(): SpanNode {
    let left = this.parseConcat();
    while (this.peek() === '|' || this.peek() === '+') {
      this.pos++;
      const right = this.parseConcat();
      left = { kind: 'union', left, right, start: left.start, end: right.end };
    }
    return left;
  }

  private parseConcat(): SpanNode {
    const items: SpanNode[] = [];
    while (this.peek() !== null && this.peek() !== ')' && this.peek() !== '|' && this.peek() !== '+') {
      items.push(this.parseQuantifier());
    }
    if (items.length === 0) throw new Error(`Unexpected token at position ${this.pos + 1}.`);
    return items.reduce((acc, node) => ({
      kind: 'concat',
      left: acc,
      right: node,
      start: acc.start,
      end: node.end,
    }));
  }

  private parseQuantifier(): SpanNode {
    let base = this.parseAtom();
    while (this.peek() === '*' || this.peek() === '?') {
      const op = this.input[this.pos++];
      base =
        op === '*'
          ? { kind: 'star', expr: base, start: base.start, end: this.pos }
          : { kind: 'optional', expr: base, start: base.start, end: this.pos };
    }
    return base;
  }

  private parseAtom(): SpanNode {
    const start = this.pos;
    const ch = this.peek();
    if (ch === null) throw new Error('Unexpected end of regular expression.');
    if (ch === '(') {
      this.pos++;
      if (this.peek() === ')') {
        this.pos++;
        return { kind: 'empty', start, end: this.pos };
      }
      const expr = this.parseUnion();
      if (this.peek() !== ')') throw new Error('Unclosed parenthesis — missing `)`.');
      this.pos++;
      return { ...expr, start, end: this.pos };
    }
    if (ch === ')' || ch === '*' || ch === '?' || ch === '|' || ch === '+') {
      throw new Error(`Unexpected operator '${ch}' at position ${this.pos + 1}.`);
    }
    this.pos++;
    if (ch === '$' || ch === 'ε' || ch === 'λ') {
      return { kind: 'empty', start, end: this.pos };
    }
    return { kind: 'char', value: ch, start, end: this.pos };
  }
}

export function buildThompsonWalkthrough(rawRegex: string): WalkthroughSession {
  const cleaned = rawRegex.replace(/\s+/g, '');
  const ast = new SpanRegexParser(cleaned).parse();

  const states: StateNode[] = [];
  const transitions: TransitionEdge[] = [];
  const frames: WalkthroughFrame[] = [];
  let sid = 0;
  let eid = 0;

  const newState = (): string => {
    const id = `q${sid++}`;
    states.push({ id, label: id, x: 160, y: 260, isInitial: false, isAccept: false });
    return id;
  };

  const addEdge = (from: string, to: string, sym: string): string => {
    const id = `te_${++eid}`;
    transitions.push({ id, from, to, symbols: [sym] });
    return id;
  };

  const pushFrame = (
    title: string,
    explanation: string,
    fragStart: string,
    fragAccept: string,
    hlStates: string[],
    hlEdges: string[],
    spanStart: number,
    spanEnd: number
  ) => {
    const snapshot: AutomatonMachine = autoLayoutMachine({
      id: `thompson_step_${frames.length}`,
      name: `Thompson: ${cleaned}`,
      type: 'eNFA',
      regex: cleaned,
      defaultInput: '',
      states: states.map((s) => ({
        ...s,
        isInitial: s.id === fragStart,
        isAccept: s.id === fragAccept,
      })),
      transitions: transitions.map((t) => ({ ...t, symbols: [...t.symbols] })),
    });

    frames.push({
      stepIndex: frames.length,
      title,
      explanation,
      machine: snapshot,
      highlightStateIds: hlStates,
      highlightEdgeIds: hlEdges,
      regexHighlight: { regex: cleaned, start: spanStart, end: spanEnd },
    });
  };

  interface Frag {
    start: string;
    accept: string;
  }

  const build = (node: SpanNode): Frag => {
    const sub = cleaned.slice(node.start, node.end);

    if (node.kind === 'empty') {
      const s = newState();
      const a = newState();
      const e = addEdge(s, a, EPSILON);
      pushFrame(
        'Empty (ε) Atom',
        `Create two states (${s} → ${a}) connected by an ε-transition.`,
        s,
        a,
        [s, a],
        [e],
        node.start,
        node.end
      );
      return { start: s, accept: a };
    }

    if (node.kind === 'char') {
      const s = newState();
      const a = newState();
      const e = addEdge(s, a, node.value);
      pushFrame(
        `Symbol Atom '${node.value}'`,
        `Create states ${s} and ${a} with transition on '${node.value}'.`,
        s,
        a,
        [s, a],
        [e],
        node.start,
        node.end
      );
      return { start: s, accept: a };
    }

    if (node.kind === 'concat') {
      const L = build(node.left);
      const R = build(node.right);
      const bridge = addEdge(L.accept, R.start, EPSILON);
      pushFrame(
        `Concatenate "${sub}"`,
        `Link accept state ${L.accept} of left sub-automaton to start state ${R.start} of right via ε.`,
        L.start,
        R.accept,
        [L.accept, R.start],
        [bridge],
        node.start,
        node.end
      );
      return { start: L.start, accept: R.accept };
    }

    if (node.kind === 'union') {
      const L = build(node.left);
      const R = build(node.right);
      const s = newState();
      const a = newState();
      const e1 = addEdge(s, L.start, EPSILON);
      const e2 = addEdge(s, R.start, EPSILON);
      const e3 = addEdge(L.accept, a, EPSILON);
      const e4 = addEdge(R.accept, a, EPSILON);
      pushFrame(
        `Union "${sub}"`,
        `Add fork state ${s} and merge state ${a} with ε-branches into both alternatives.`,
        s,
        a,
        [s, a],
        [e1, e2, e3, e4],
        node.start,
        node.end
      );
      return { start: s, accept: a };
    }

    if (node.kind === 'star') {
      const inner = build(node.expr);
      const s = newState();
      const a = newState();
      const e1 = addEdge(s, inner.start, EPSILON);
      const e2 = addEdge(s, a, EPSILON);
      const e3 = addEdge(inner.accept, inner.start, EPSILON);
      const e4 = addEdge(inner.accept, a, EPSILON);
      pushFrame(
        `Kleene Star "${sub}"`,
        `Wrap with new start ${s} & accept ${a}: add bypass ε (${s}→${a}) and loop-back ε (${inner.accept}→${inner.start}).`,
        s,
        a,
        [s, a],
        [e1, e2, e3, e4],
        node.start,
        node.end
      );
      return { start: s, accept: a };
    }

    // optional `?`
    const inner = build(node.expr);
    const s = newState();
    const a = newState();
    const e1 = addEdge(s, inner.start, EPSILON);
    const e2 = addEdge(s, a, EPSILON);
    const e3 = addEdge(inner.accept, a, EPSILON);
    pushFrame(
      `Optional "${sub}"`,
      `Wrap with start ${s} & accept ${a}, adding a zero-length bypass ε (${s}→${a}).`,
      s,
      a,
      [s, a],
      [e1, e2, e3],
      node.start,
      node.end
    );
    return { start: s, accept: a };
  };

  build(ast);
  const finalMachine = frames[frames.length - 1].machine;

  return {
    kind: 'thompson',
    title: "Thompson's Construction",
    subtitle: `Regex "${cleaned}" → ε-NFA (${finalMachine.states.length} states)`,
    frames,
    finalMachine,
  };
}

// ============================================================================
// 2. SUBSET CONSTRUCTION WALKTHROUGH (NFA / ε-NFA -> DFA)
// ============================================================================

export function buildSubsetWalkthrough(source: AutomatonMachine): WalkthroughSession {
  if (!isRegularFiniteAutomaton(source.type)) {
    throw new Error('Subset construction applies to DFA, NFA, and ε-NFA machines.');
  }

  const alphabet = getAlphabet(source);
  const labelById = new Map(source.states.map((s) => [s.id, s.label]));
  const acceptSet = new Set(source.states.filter((s) => s.isAccept).map((s) => s.id));
  const initials = source.states.filter((s) => s.isInitial);
  const startIds = initials.length > 0 ? initials.map((s) => s.id) : source.states[0] ? [source.states[0].id] : [];
  if (startIds.length === 0) throw new Error('Source automaton has no states.');
  const initialLabelStr = startIds.map((id) => labelById.get(id) ?? id).join(', ');

  const keyOf = (ids: string[]) => [...ids].sort().join(',');

  const dfaStates: StateNode[] = [];
  const dfaEdges: TransitionEdge[] = [];
  const rows: SubsetTableRow[] = [];
  const subsetByKey = new Map<string, { dfaId: string; label: string; nfaIds: string[]; rowIdx: number }>();
  const queue: string[] = [];
  const frames: WalkthroughFrame[] = [];

  const registerSubset = (nfaIds: string[], isInitial: boolean) => {
    const sorted = Array.from(new Set(nfaIds)).sort();
    const key = keyOf(sorted);
    const existing = subsetByKey.get(key);
    if (existing) return { entry: existing, created: false };

    const idx = dfaStates.length;
    const dfaId = `D${idx}`;
    const isAccept = sorted.some((id) => acceptSet.has(id));
    dfaStates.push({
      id: dfaId,
      label: dfaId,
      x: 180,
      y: 260,
      isInitial,
      isAccept,
    });
    const rowIdx = rows.length;
    rows.push({
      dfaLabel: dfaId,
      nfaLabels: sorted.map((id) => labelById.get(id) ?? id),
      transitions: {},
      isInitial,
      isAccept,
    });
    const entry = { dfaId, label: dfaId, nfaIds: sorted, rowIdx };
    subsetByKey.set(key, entry);
    queue.push(key);
    return { entry, created: true };
  };

  const snapshotFrame = (
    title: string,
    explanation: string,
    hlStates: string[],
    hlEdges: string[],
    currentRowIdx?: number,
    newRowIdx?: number,
    activeSymbol?: string
  ) => {
    // Merge parallel edges cleanly for display
    const mergedMap = new Map<string, TransitionEdge>();
    const hlEdgePairs = new Set(
      dfaEdges.filter((e) => hlEdges.includes(e.id)).map((e) => `${e.from}->${e.to}`)
    );
    for (const e of dfaEdges) {
      const pairKey = `${e.from}->${e.to}`;
      const existing = mergedMap.get(pairKey);
      if (existing) {
        for (const s of e.symbols) {
          if (!existing.symbols.includes(s)) existing.symbols.push(s);
        }
      } else {
        mergedMap.set(pairKey, { ...e, symbols: [...e.symbols] });
      }
    }
    const mergedEdges = Array.from(mergedMap.values());
    const mergedHlEdges = mergedEdges
      .filter((e) => hlEdgePairs.has(`${e.from}->${e.to}`))
      .map((e) => e.id);

    const machine = autoLayoutMachine({
      id: `subset_step_${frames.length}`,
      name: `${source.name} (DFA)`,
      type: 'DFA',
      defaultInput: source.defaultInput,
      states: dfaStates.map((s) => ({ ...s })),
      transitions: mergedEdges,
    });

    frames.push({
      stepIndex: frames.length,
      title,
      explanation,
      machine,
      highlightStateIds: hlStates,
      highlightEdgeIds: mergedHlEdges,
      subsetTable: {
        alphabet,
        activeSymbol,
        rows: rows.map((r, i) => ({
          ...r,
          nfaLabels: [...r.nfaLabels],
          transitions: { ...r.transitions },
          isCurrent: i === currentRowIdx,
          isNew: i === newRowIdx,
        })),
      },
    });
  };

  // Step 0: Initial ε-closure
  const startClosure = computeEpsilonClosure(startIds, source.transitions).states;
  const { entry: startEntry } = registerSubset(startClosure, true);
  snapshotFrame(
    `Start State ${startEntry.label}`,
    `Compute ε-closure({${initialLabelStr}}) = {${startEntry.nfaIds
      .map((id) => labelById.get(id) ?? id)
      .join(', ')}} → initial DFA state ${startEntry.label}${startEntry.nfaIds.some((id) => acceptSet.has(id)) ? ' (Accepting)' : ''}.`,
    [startEntry.dfaId],
    [],
    0,
    0
  );

  let edgeSeq = 1;
  const MAX_WALKTHROUGH_SUBSETS = 48;

  while (queue.length > 0 && dfaStates.length <= MAX_WALKTHROUGH_SUBSETS) {
    const currKey = queue.shift()!;
    const curr = subsetByKey.get(currKey)!;

    for (const sym of alphabet) {
      const moved = new Set<string>();
      for (const sid of curr.nfaIds) {
        for (const t of source.transitions) {
          if (t.from === sid && t.symbols.includes(sym)) {
            moved.add(t.to);
          }
        }
      }
      if (moved.size === 0) {
        rows[curr.rowIdx].transitions[sym] = '∅';
        continue;
      }
      const nextClosure = computeEpsilonClosure(Array.from(moved), source.transitions).states;
      const { entry: target, created } = registerSubset(nextClosure, false);
      rows[curr.rowIdx].transitions[sym] = target.label;

      const edgeId = `se_${edgeSeq++}`;
      dfaEdges.push({ id: edgeId, from: curr.dfaId, to: target.dfaId, symbols: [sym] });

      const targetLabels = target.nfaIds.map((id) => labelById.get(id) ?? id).join(', ');
      snapshotFrame(
        `δ(${curr.label}, '${sym}') → ${target.label}`,
        created
          ? `Discovered new subset {${targetLabels}} → created ${target.label}${dfaStates[target.rowIdx].isAccept ? ' (Accepting)' : ''} and added transition '${sym}'.`
          : `Reached existing subset {${targetLabels}} (${target.label}) and added transition '${sym}'.`,
        created ? [target.dfaId] : [curr.dfaId, target.dfaId],
        [edgeId],
        curr.rowIdx,
        created ? target.rowIdx : undefined,
        sym
      );
    }
  }

  const finalMachine = frames[frames.length - 1].machine;
  return {
    kind: 'subset',
    title: 'Subset Construction (NFA → DFA)',
    subtitle: `${source.states.length}-state ${source.type === 'eNFA' ? 'ε-NFA' : source.type} → ${finalMachine.states.length}-state DFA`,
    frames,
    finalMachine,
  };
}

// ============================================================================
// 3. DFA MINIMIZATION WALKTHROUGH (Moore / Hopcroft Partition Refinement)
// ============================================================================

export function buildMinimizationWalkthrough(source: AutomatonMachine): WalkthroughSession {
  if (!isRegularFiniteAutomaton(source.type)) {
    throw new Error('DFA minimization applies to DFA, NFA, and ε-NFA machines.');
  }

  const baseDfa = source.type === 'DFA' ? source : convertNfaToDfa(source);
  const alphabet = getAlphabet(baseDfa);
  const initial = baseDfa.states.find((s) => s.isInitial) ?? baseDfa.states[0];
  if (!initial) throw new Error('Automaton has no states.');

  // Step 0: Reachable states only
  const reachable = new Set<string>([initial.id]);
  const rQueue = [initial.id];
  while (rQueue.length > 0) {
    const u = rQueue.shift()!;
    for (const t of baseDfa.transitions) {
      if (t.from === u && !reachable.has(t.to)) {
        reachable.add(t.to);
        rQueue.push(t.to);
      }
    }
  }

  const workDfa: AutomatonMachine = autoLayoutMachine({
    ...baseDfa,
    type: 'DFA',
    states: baseDfa.states.filter((s) => reachable.has(s.id)).map((s) => ({ ...s })),
    transitions: baseDfa.transitions
      .filter((t) => reachable.has(t.from) && reachable.has(t.to))
      .map((t) => ({ ...t, symbols: t.symbols.filter((sym) => !isEpsilonSymbol(sym)) })),
  });

  const delta = new Map<string, Map<string, string>>();
  for (const s of workDfa.states) delta.set(s.id, new Map());
  for (const t of workDfa.transitions) {
    const row = delta.get(t.from)!;
    for (const sym of t.symbols) {
      if (!row.has(sym)) row.set(sym, t.to);
    }
  }

  const stateById = new Map(workDfa.states.map((s) => [s.id, s]));
  const acceptIds = workDfa.states.filter((s) => s.isAccept).map((s) => s.id);
  const nonAcceptIds = workDfa.states.filter((s) => !s.isAccept).map((s) => s.id);

  let partitions: string[][] = [];
  if (nonAcceptIds.length > 0) partitions.push(nonAcceptIds);
  if (acceptIds.length > 0) partitions.push(acceptIds);
  if (partitions.length === 0) partitions = [workDfa.states.map((s) => s.id)];

  const frames: WalkthroughFrame[] = [];

  const pushPartitionFrame = (
    title: string,
    explanation: string,
    highlightedGroupIdx?: number,
    splitSymbol?: string
  ) => {
    const stateGroupMap: Record<string, number> = {};
    const groups: PartitionGroupInfo[] = partitions.map((grp, gIdx) => {
      for (const id of grp) stateGroupMap[id] = gIdx;
      return {
        groupIndex: gIdx,
        label: `P${gIdx}`,
        stateLabels: grp.map((id) => stateById.get(id)?.label ?? id),
        isAccept: grp.some((id) => stateById.get(id)?.isAccept),
        isHighlighted: gIdx === highlightedGroupIdx,
      };
    });

    const hlStates = highlightedGroupIdx !== undefined ? partitions[highlightedGroupIdx] ?? [] : [];

    frames.push({
      stepIndex: frames.length,
      title,
      explanation,
      machine: workDfa,
      highlightStateIds: hlStates,
      highlightEdgeIds: [],
      partitions: {
        groups,
        stateGroupMap,
        splitSymbol,
      },
    });
  };

  const prunedCount = baseDfa.states.length - workDfa.states.length;
  pushPartitionFrame(
    'Initial Partition P₀',
    `${prunedCount > 0 ? `Pruned ${prunedCount} unreachable state(s). ` : ''}Split reachable states into Non-Accepting and Accepting equivalence classes (${partitions.length} group${partitions.length === 1 ? '' : 's'}).`
  );

  // Iterative partition refinement — record every single distinguishing split!
  let changed = true;
  let guard = 0;
  while (changed && guard < 100) {
    changed = false;
    guard++;

    const groupOf = new Map<string, number>();
    partitions.forEach((grp, gIdx) => grp.forEach((id) => groupOf.set(id, gIdx)));

    for (let gIdx = 0; gIdx < partitions.length; gIdx++) {
      const grp = partitions[gIdx];
      if (grp.length <= 1) continue;

      let splitFound = false;
      for (const sym of alphabet) {
        const buckets = new Map<number, string[]>();
        for (const id of grp) {
          const target = delta.get(id)?.get(sym);
          const targetGroup = target !== undefined ? (groupOf.get(target) ?? -1) : -1;
          const list = buckets.get(targetGroup) ?? [];
          list.push(id);
          buckets.set(targetGroup, list);
        }

        if (buckets.size > 1) {
          const splitGroups = Array.from(buckets.values());
          const origLabels = grp.map((id) => stateById.get(id)?.label ?? id).join(', ');
          const splitSummary = splitGroups
            .map((sg) => `{${sg.map((id) => stateById.get(id)?.label ?? id).join(', ')}}`)
            .join(' + ');

          partitions = [
            ...partitions.slice(0, gIdx),
            ...splitGroups,
            ...partitions.slice(gIdx + 1),
          ];

          pushPartitionFrame(
            `Split P${gIdx} on '${sym}'`,
            `States {${origLabels}} transition to different groups on '${sym}' → refined into ${splitSummary}.`,
            gIdx,
            sym
          );

          changed = true;
          splitFound = true;
          break;
        }
      }
      if (splitFound) break;
    }
  }

  // Final Step: Ensure initial state's equivalence class is q0, then collapse each partition into one minimal state!
  const initGroupIdx = partitions.findIndex((g) => g.includes(initial.id));
  if (initGroupIdx > 0) {
    const [initGroup] = partitions.splice(initGroupIdx, 1);
    partitions.unshift(initGroup);
  }
  const finalGroupOf = new Map<string, number>();
  partitions.forEach((grp, gIdx) => grp.forEach((id) => finalGroupOf.set(id, gIdx)));

  const minStates: StateNode[] = partitions.map((grp, gIdx) => ({
    id: `m${gIdx}`,
    label: `q${gIdx}`,
    x: 180,
    y: 260,
    isInitial: grp.includes(initial.id),
    isAccept: grp.some((id) => stateById.get(id)?.isAccept),
  }));

  const mergedEdges = new Map<string, TransitionEdge>();
  let eid = 1;
  for (let gIdx = 0; gIdx < partitions.length; gIdx++) {
    const rep = partitions[gIdx][0];
    const row = delta.get(rep);
    if (!row) continue;
    for (const sym of alphabet) {
      const toOrig = row.get(sym);
      if (toOrig === undefined) continue;
      const toGroup = finalGroupOf.get(toOrig);
      if (toGroup === undefined) continue;
      const key = `m${gIdx}->m${toGroup}`;
      const existing = mergedEdges.get(key);
      if (existing) {
        if (!existing.symbols.includes(sym)) existing.symbols.push(sym);
      } else {
        mergedEdges.set(key, {
          id: `me_${eid++}`,
          from: `m${gIdx}`,
          to: `m${toGroup}`,
          symbols: [sym],
        });
      }
    }
  }

  const finalMachine = autoLayoutMachine({
    id: `min_${Date.now()}`,
    name: `${source.name} (Minimal)`,
    type: 'DFA',
    defaultInput: source.defaultInput,
    states: minStates,
    transitions: Array.from(mergedEdges.values()),
  });

  const finalGroups: PartitionGroupInfo[] = partitions.map((grp, gIdx) => ({
    groupIndex: gIdx,
    label: `q${gIdx}`,
    stateLabels: grp.map((id) => stateById.get(id)?.label ?? id),
    isAccept: grp.some((id) => stateById.get(id)?.isAccept),
  }));

  frames.push({
    stepIndex: frames.length,
    title: `Minimal DFA (${finalMachine.states.length} states)`,
    explanation: `No further splits possible. Merged ${workDfa.states.length} reachable states into ${finalMachine.states.length} canonical equivalence classes.`,
    machine: finalMachine,
    highlightStateIds: finalMachine.states.map((s) => s.id),
    highlightEdgeIds: [],
    partitions: {
      groups: finalGroups,
      stateGroupMap: Object.fromEntries(finalMachine.states.map((s, i) => [s.id, i])),
    },
  });

  return {
    kind: 'minimize',
    title: 'DFA Minimization (Partition Refinement)',
    subtitle: `${baseDfa.states.length} states → ${finalMachine.states.length} minimal states`,
    frames,
    finalMachine,
  };
}
