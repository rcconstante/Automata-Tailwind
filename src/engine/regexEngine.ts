import {
  EPSILON,
  autoLayoutMachine,
  convertEnfaToNfa,
  convertNfaToDfa,
  findShortestAcceptedString,
  minimizeDfa,
} from './automataEngine';
import { LRUCache } from '../lib/cache';
import { AutomatonMachine, StateNode, TransitionEdge } from './types';

const compiledRegexCache = new LRUCache<string, AutomatonMachine>(64);

function cloneCompiledMachine(m: AutomatonMachine, customName?: string): AutomatonMachine {
  return {
    ...m,
    id: `regex_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: customName || m.name,
    states: m.states.map((s) => ({ ...s })),
    transitions: m.transitions.map((t) => ({ ...t, symbols: [...t.symbols] })),
    sampleTests: m.sampleTests ? m.sampleTests.map((t) => ({ ...t })) : undefined,
  };
}

type RegexNode =
  | { kind: 'empty' }
  | { kind: 'char'; value: string }
  | { kind: 'concat'; left: RegexNode; right: RegexNode }
  | { kind: 'union'; left: RegexNode; right: RegexNode }
  | { kind: 'star'; expr: RegexNode }
  | { kind: 'optional'; expr: RegexNode };

/**
 * Recursive-descent parser for formal regular expressions.
 * Supports:
 * - Alphanumerics and standard symbols
 * - Union: `|` or `+` (matching classic formal languages notation like `(a+b)*`)
 * - Concatenation (implicit)
 * - Kleene star: `*`
 * - Optional: `?`
 * - Empty string: `$` or `ε`
 * - Grouping: `(` `)`
 */
class RegexParser {
  private input: string;
  private pos = 0;

  constructor(raw: string) {
    this.input = raw.replace(/\s+/g, '');
  }

  parse(): RegexNode {
    if (this.input.length === 0) {
      throw new Error('Regular expression cannot be empty.');
    }
    const ast = this.parseUnion();
    if (this.pos < this.input.length) {
      throw new Error(`Unexpected character '${this.input[this.pos]}' at position ${this.pos + 1}.`);
    }
    return ast;
  }

  private peek(): string | null {
    return this.pos < this.input.length ? this.input[this.pos] : null;
  }

  private consume(): string {
    return this.input[this.pos++];
  }

  private parseUnion(): RegexNode {
    let left = this.parseConcat();
    while (this.peek() === '|' || this.peek() === '+') {
      this.consume();
      if (this.peek() === null || this.peek() === ')' || this.peek() === '|' || this.peek() === '+') {
        throw new Error(`Missing expression after union operator at position ${this.pos}.`);
      }
      const right = this.parseConcat();
      left = { kind: 'union', left, right };
    }
    return left;
  }

  private parseConcat(): RegexNode {
    const items: RegexNode[] = [];
    while (this.peek() !== null && this.peek() !== ')' && this.peek() !== '|' && this.peek() !== '+') {
      items.push(this.parseQuantifier());
    }
    if (items.length === 0) {
      throw new Error(`Unexpected token at position ${this.pos + 1}.`);
    }
    return items.reduce((acc, node) => ({ kind: 'concat', left: acc, right: node }));
  }

  private parseQuantifier(): RegexNode {
    let base = this.parseAtom();
    while (this.peek() === '*' || this.peek() === '?') {
      const op = this.consume();
      if (op === '*') {
        base = { kind: 'star', expr: base };
      } else {
        base = { kind: 'optional', expr: base };
      }
    }
    return base;
  }

  private parseAtom(): RegexNode {
    const ch = this.peek();
    if (ch === null) {
      throw new Error('Unexpected end of regular expression.');
    }
    if (ch === '(') {
      this.consume();
      if (this.peek() === ')') {
        this.consume();
        return { kind: 'empty' };
      }
      const expr = this.parseUnion();
      if (this.peek() !== ')') {
        throw new Error('Unclosed parenthesis — missing `)`.');
      }
      this.consume();
      return expr;
    }
    if (ch === ')' || ch === '*' || ch === '?' || ch === '|' || ch === '+') {
      throw new Error(`Unexpected operator '${ch}' at position ${this.pos + 1}.`);
    }
    this.consume();
    if (ch === '$' || ch === 'ε' || ch === 'λ') {
      return { kind: 'empty' };
    }
    return { kind: 'char', value: ch };
  }
}

export function validateRegexSyntax(regex: string): { valid: boolean; error?: string } {
  try {
    new RegexParser(regex).parse();
    return { valid: true };
  } catch (e) {
    return { valid: false, error: e instanceof Error ? e.message : 'Invalid regular expression.' };
  }
}

interface Fragment {
  start: string;
  accept: string;
}

/**
 * Compile a regular expression directly into an eNFA, NFA, or minimized DFA
 * with clean auto-layouted coordinates ready for the interactive canvas.
 */
export function compileRegexToMachine(
  regex: string,
  targetType: 'DFA' | 'NFA' | 'eNFA' = 'DFA',
  customName?: string
): AutomatonMachine {
  const normalizedRegex = regex.replace(/\s+/g, '');
  const cacheKey = `${targetType}::${normalizedRegex}`;
  const cached = compiledRegexCache.get(cacheKey);
  if (cached) {
    return cloneCompiledMachine(cached, customName);
  }

  const ast = new RegexParser(regex).parse();

  let stateIdx = 0;
  let edgeIdx = 1;
  const states: StateNode[] = [];
  const transitions: TransitionEdge[] = [];

  const newState = (): string => {
    const id = `q${stateIdx++}`;
    states.push({ id, label: id, x: 0, y: 0, isInitial: false, isAccept: false });
    return id;
  };

  const addEdge = (from: string, to: string, symbol: string) => {
    const existing = transitions.find((t) => t.from === from && t.to === to);
    if (existing) {
      if (!existing.symbols.includes(symbol)) {
        existing.symbols.push(symbol);
      }
    } else {
      transitions.push({ id: `t_${edgeIdx++}`, from, to, symbols: [symbol] });
    }
  };

  const build = (node: RegexNode): Fragment => {
    switch (node.kind) {
      case 'empty': {
        const s = newState();
        const e = newState();
        addEdge(s, e, EPSILON);
        return { start: s, accept: e };
      }
      case 'char': {
        const s = newState();
        const e = newState();
        addEdge(s, e, node.value);
        return { start: s, accept: e };
      }
      case 'concat': {
        const left = build(node.left);
        const right = build(node.right);
        // Merge right.start directly into left.accept to avoid redundant ε-glue states
        for (const t of transitions) {
          if (t.from === right.start) t.from = left.accept;
          if (t.to === right.start) t.to = left.accept;
        }
        // Deduplicate any edges that became parallel after merge
        const mergedMap = new Map<string, TransitionEdge>();
        for (const t of transitions) {
          const key = `${t.from}=>${t.to}`;
          const prev = mergedMap.get(key);
          if (prev) {
            for (const sym of t.symbols) {
              if (!prev.symbols.includes(sym)) prev.symbols.push(sym);
            }
          } else {
            mergedMap.set(key, t);
          }
        }
        transitions.length = 0;
        mergedMap.forEach((t) => transitions.push(t));
        const removeIdx = states.findIndex((s) => s.id === right.start);
        if (removeIdx !== -1) states.splice(removeIdx, 1);
        return {
          start: left.start,
          accept: right.accept === right.start ? left.accept : right.accept,
        };
      }
      case 'union': {
        const s = newState();
        const e = newState();
        const left = build(node.left);
        const right = build(node.right);
        addEdge(s, left.start, EPSILON);
        addEdge(s, right.start, EPSILON);
        addEdge(left.accept, e, EPSILON);
        addEdge(right.accept, e, EPSILON);
        return { start: s, accept: e };
      }
      case 'star': {
        const s = newState();
        const e = newState();
        const inner = build(node.expr);
        addEdge(s, inner.start, EPSILON);
        addEdge(s, e, EPSILON);
        addEdge(inner.accept, inner.start, EPSILON);
        addEdge(inner.accept, e, EPSILON);
        return { start: s, accept: e };
      }
      case 'optional': {
        const s = newState();
        const e = newState();
        const inner = build(node.expr);
        addEdge(s, inner.start, EPSILON);
        addEdge(s, e, EPSILON);
        addEdge(inner.accept, e, EPSILON);
        return { start: s, accept: e };
      }
    }
  };

  const frag = build(ast);
  // Relabel states cleanly q0, q1, ... starting from frag.start
  const startNode = states.find((s) => s.id === frag.start)!;
  const ordered = [startNode, ...states.filter((s) => s.id !== frag.start)];
  const relabelMap = new Map<string, string>();
  const cleanStates: StateNode[] = ordered.map((s, idx) => {
    const newId = `q${idx}`;
    relabelMap.set(s.id, newId);
    return {
      id: newId,
      label: newId,
      x: 0,
      y: 0,
      isInitial: s.id === frag.start,
      isAccept: s.id === frag.accept,
    };
  });
  const cleanTransitions: TransitionEdge[] = transitions.map((t, idx) => ({
    id: `t_${idx + 1}`,
    from: relabelMap.get(t.from)!,
    to: relabelMap.get(t.to)!,
    symbols: [...t.symbols],
  }));

  // Extract a reasonable sample input from the alphabet
  const chars = Array.from(
    new Set(
      cleanTransitions
        .flatMap((t) => t.symbols)
        .filter((sym) => sym !== EPSILON)
    )
  ).sort();
  const sampleInput = chars.length > 0 ? chars.slice(0, 2).join('') + chars[0] : '';

  const baseEnfa: AutomatonMachine = {
    id: `regex_${Date.now()}`,
    name: customName || `Regex: ${regex}`,
    type: 'eNFA',
    description: `Compiled from regular expression ${regex}`,
    regex,
    states: cleanStates,
    transitions: cleanTransitions,
    defaultInput: sampleInput,
  };

  let result: AutomatonMachine;
  if (targetType === 'eNFA') {
    const laidOut = autoLayoutMachine(baseEnfa);
    const sample = findShortestAcceptedString(laidOut);
    result = { ...laidOut, defaultInput: sample ?? sampleInput };
  } else if (targetType === 'NFA') {
    const nfa = convertEnfaToNfa(baseEnfa);
    const sample = findShortestAcceptedString(nfa);
    result = { ...nfa, name: customName || `Regex: ${regex}`, regex, defaultInput: sample ?? sampleInput };
  } else {
    const dfa = minimizeDfa(convertNfaToDfa(baseEnfa));
    const sample = findShortestAcceptedString(dfa);
    result = { ...dfa, name: customName || `Regex: ${regex}`, regex, defaultInput: sample ?? sampleInput };
  }

  compiledRegexCache.set(cacheKey, result);
  return cloneCompiledMachine(result, customName);
}
