import { AutomatonMachine, StateNode, TransitionEdge } from './types';
import { autoLayoutMachine, EPSILON, isEpsilonSymbol } from './automataEngine';

export interface CfgProduction {
  lhs: string;
  /** Empty array [] represents ε (empty string) */
  rhs: string[];
}

export interface CfgGrammar {
  startSymbol: string;
  nonTerminals: string[];
  terminals: string[];
  productions: CfgProduction[];
}

export interface CnfStage {
  step: number;
  title: string;
  description: string;
  grammar: CfgGrammar;
}

export interface ParseTreeNode {
  id: string;
  symbol: string;
  isTerminal: boolean;
  /** Token span [start, end) in input */
  spanStart: number;
  spanEnd: number;
  children: ParseTreeNode[];
}

export interface CykCellEntry {
  symbol: string;
  /** Split index k (for len >= 2) and child symbols */
  splits: { k: number; left: string; right: string }[];
}

export interface CykResult {
  accepted: boolean;
  tokens: string[];
  /** table[len - 1][start] = list of non-terminals deriving tokens[start .. start + len) */
  table: CykCellEntry[][][];
  trees: ParseTreeNode[];
}

export interface EarleyResult {
  accepted: boolean;
  ambiguous: boolean;
  tokens: string[];
  trees: ParseTreeNode[];
}

export interface CfgPreset {
  id: string;
  name: string;
  description: string;
  source: string;
  defaultInput: string;
}

export const CFG_PRESETS: CfgPreset[] = [
  {
    id: 'cfg-arith-ambiguous',
    name: 'Arithmetic Expressions (Ambiguous)',
    description: 'Classic ambiguous expression grammar showing multiple parse trees for n+n*n.',
    source: 'E -> E + E | E * E | ( E ) | n',
    defaultInput: 'n+n*n',
  },
  {
    id: 'cfg-anbn',
    name: 'Balanced aⁿbⁿ',
    description: 'Context-free language { aⁿbⁿ | n ≥ 1 } with clean nested derivation tree.',
    source: 'S -> a S b | a b',
    defaultInput: 'aaabbb',
  },
  {
    id: 'cfg-parens',
    name: 'Balanced Parentheses',
    description: 'Dyck language of properly nested parentheses including ε-productions.',
    source: 'S -> ( S ) S | ε',
    defaultInput: '(()())',
  },
  {
    id: 'cfg-palindrome',
    name: 'Binary Palindromes',
    description: 'All even and odd binary palindromes over {0, 1}.',
    source: 'S -> 0 S 0 | 1 S 1 | 0 | 1 | ε',
    defaultInput: '0110',
  },
];

function isNonTerminalToken(tok: string, knownNTs: Set<string>): boolean {
  if (knownNTs.has(tok)) return true;
  if (/^<[^>]+>$/.test(tok)) return true;
  return /^[A-Z][A-Z0-9_']*$/.test(tok);
}

function dedupeProductions(prods: CfgProduction[]): CfgProduction[] {
  const seen = new Set<string>();
  const out: CfgProduction[] = [];
  for (const p of prods) {
    const key = `${p.lhs}->${p.rhs.join(' ')}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ lhs: p.lhs, rhs: [...p.rhs] });
    }
  }
  return out;
}

function buildGrammarMeta(startSymbol: string, productions: CfgProduction[]): CfgGrammar {
  const cleanProds = dedupeProductions(productions);
  const ntSet = new Set<string>([startSymbol]);
  for (const p of cleanProds) ntSet.add(p.lhs);
  const termSet = new Set<string>();
  for (const p of cleanProds) {
    for (const sym of p.rhs) {
      if (!ntSet.has(sym)) termSet.add(sym);
    }
  }
  return {
    startSymbol,
    nonTerminals: Array.from(ntSet),
    terminals: Array.from(termSet).sort(),
    productions: cleanProds,
  };
}

/**
 * Format a CFG grammar cleanly as textbook production lines (`S → a S b | ε`).
 */
export function formatCfgGrammar(grammar: CfgGrammar): string {
  const grouped = new Map<string, string[][]>();
  for (const nt of grammar.nonTerminals) grouped.set(nt, []);
  for (const p of grammar.productions) {
    const list = grouped.get(p.lhs) ?? [];
    list.push(p.rhs);
    grouped.set(p.lhs, list);
  }
  const lines: string[] = [];
  for (const [lhs, rhss] of grouped.entries()) {
    if (rhss.length === 0) continue;
    const rhsStr = rhss
      .map((r) => (r.length === 0 ? EPSILON : r.join(' ')))
      .join(' | ');
    lines.push(`${lhs} → ${rhsStr}`);
  }
  return lines.join('\n');
}

/**
 * Parse textbook CFG syntax into a structured CfgGrammar.
 * Supports both spaced tokens (`E -> E + E | n`) and compact single-char notation (`S -> aSb | ε`).
 */
export function parseCfg(source: string): { grammar?: CfgGrammar; error?: string } {
  const rawLines = source
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, '').trim())
    .filter((l) => l.length > 0);

  if (rawLines.length === 0) {
    return { error: 'Enter at least one production rule (e.g. S -> a S b | ε).' };
  }

  const parsedLines: { lhs: string; rhsRaw: string }[] = [];
  const declaredNTs = new Set<string>();

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_']*|<[^>]+>)\s*(?:->|→|::=)\s*(.+)$/);
    if (!match) {
      return { error: `Line ${i + 1}: expected "A -> rhs" syntax.` };
    }
    const lhs = match[1].trim();
    const rhsRaw = match[2].trim();
    declaredNTs.add(lhs);
    parsedLines.push({ lhs, rhsRaw });
  }

  const startSymbol = parsedLines[0].lhs;
  const productions: CfgProduction[] = [];

  for (const { lhs, rhsRaw } of parsedLines) {
    const alts = rhsRaw.split('|');
    for (const altRaw of alts) {
      const alt = altRaw.trim();
      if (alt === '' || alt === EPSILON || alt === 'λ' || alt === 'eps' || alt === '""') {
        productions.push({ lhs, rhs: [] });
        continue;
      }
      // Tokenize: if contains whitespace, split by whitespace; else split into bracketed tags or single chars
      let tokens: string[];
      if (/\s/.test(alt)) {
        tokens = alt.split(/\s+/).filter(Boolean);
      } else {
        const matches = alt.match(/<[^>]+>|./g) ?? [];
        tokens = matches;
      }

      if (tokens.length === 1 && (tokens[0] === EPSILON || tokens[0] === 'λ' || tokens[0] === 'eps')) {
        productions.push({ lhs, rhs: [] });
      } else {
        productions.push({ lhs, rhs: tokens });
      }
    }
  }

  // Ensure any referenced uppercase/bracketed symbols are tracked cleanly
  const grammar = buildGrammarMeta(startSymbol, productions);
  // Check for undefined non-terminals that look like uppercase variables? Keep them as terminals unless LHS exists
  void isNonTerminalToken;
  return { grammar };
}

/**
 * Tokenize an input string against a CFG's terminal alphabet (supports multi-char terminals or single chars).
 */
export function tokenizeCfgInput(rawInput: string, grammar: CfgGrammar): string[] {
  const trimmed = rawInput.trim();
  if (trimmed === '' || trimmed === EPSILON || trimmed === 'λ') return [];
  if (/\s/.test(trimmed)) {
    return trimmed.split(/\s+/).filter(Boolean);
  }
  // Greedy longest-match against known terminals (handles multi-char tokens like `id`, `num`, etc.)
  const sortedTerms = [...grammar.terminals].sort((a, b) => b.length - a.length);
  const tokens: string[] = [];
  let pos = 0;
  while (pos < trimmed.length) {
    let matched: string | null = null;
    for (const t of sortedTerms) {
      if (t.length > 0 && trimmed.startsWith(t, pos)) {
        matched = t;
        break;
      }
    }
    if (matched) {
      tokens.push(matched);
      pos += matched.length;
    } else {
      tokens.push(trimmed[pos]);
      pos += 1;
    }
  }
  return tokens;
}

function computeNullable(grammar: CfgGrammar): Set<string> {
  const nullable = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of grammar.productions) {
      if (nullable.has(p.lhs)) continue;
      if (p.rhs.length === 0 || p.rhs.every((sym) => nullable.has(sym))) {
        nullable.add(p.lhs);
        changed = true;
      }
    }
  }
  return nullable;
}

/**
 * 5-Stage Chomsky Normal Form (CNF) Conversion Pipeline:
 * 1. Start Symbol Isolation (S0 -> S)
 * 2. Eliminate ε-Productions
 * 3. Eliminate Unit Productions (A -> B)
 * 4. Prune Non-Generating & Unreachable Symbols
 * 5. Isolate Terminals & Binarize Rules (every rule strictly A -> BC, A -> a, or S0 -> ε)
 */
export function convertCfgToCnf(inputGrammar: CfgGrammar): {
  cnf: CfgGrammar;
  stages: CnfStage[];
} {
  const stages: CnfStage[] = [];
  let start = inputGrammar.startSymbol;
  let prods = dedupeProductions(inputGrammar.productions);

  const usedNT = () => {
    const s = new Set<string>([start]);
    for (const p of prods) {
      s.add(p.lhs);
      for (const sym of p.rhs) s.add(sym);
    }
    return s;
  };

  const freshVar = (prefix: string): string => {
    const used = usedNT();
    if (!used.has(prefix)) return prefix;
    let i = 1;
    while (used.has(`${prefix}${i}`)) i++;
    return `${prefix}${i}`;
  };

  // Stage 1: Isolate Start Symbol if it appears on any RHS
  const startOnRhs = prods.some((p) => p.rhs.includes(start));
  if (startOnRhs) {
    const newStart = freshVar('S0');
    prods = [{ lhs: newStart, rhs: [start] }, ...prods];
    start = newStart;
  }
  stages.push({
    step: 1,
    title: 'Start Symbol Isolation',
    description: startOnRhs
      ? `Added fresh start variable ${start} → ${inputGrammar.startSymbol} so start symbol never appears on any right-hand side.`
      : `Start symbol ${start} never appears on a right-hand side — no wrapper needed.`,
    grammar: buildGrammarMeta(start, prods),
  });

  // Stage 2: Eliminate ε-Productions
  const g1 = buildGrammarMeta(start, prods);
  const nullable = computeNullable(g1);
  const startNullable = nullable.has(start);
  const noEps: CfgProduction[] = [];

  for (const p of prods) {
    if (p.rhs.length === 0) continue;
    const nullPositions: number[] = [];
    p.rhs.forEach((sym, idx) => {
      if (nullable.has(sym)) nullPositions.push(idx);
    });
    // Cap subset blowup cleanly on pathological rules
    const count = Math.min(nullPositions.length, 10);
    const totalMasks = 1 << count;
    for (let mask = 0; mask < totalMasks; mask++) {
      const omit = new Set<number>();
      for (let bit = 0; bit < count; bit++) {
        if (mask & (1 << bit)) omit.add(nullPositions[bit]);
      }
      const nextRhs = p.rhs.filter((_, idx) => !omit.has(idx));
      if (nextRhs.length > 0) {
        noEps.push({ lhs: p.lhs, rhs: nextRhs });
      }
    }
  }
  if (startNullable) {
    noEps.push({ lhs: start, rhs: [] });
  }
  prods = dedupeProductions(noEps);
  stages.push({
    step: 2,
    title: 'Eliminate ε-Productions',
    description:
      nullable.size > 0
        ? `Nullable set = {${Array.from(nullable).join(', ')}}. Expanded nullable occurrences${startNullable ? ` and preserved ${start} → ε` : ''}.`
        : 'No nullable variables detected.',
    grammar: buildGrammarMeta(start, prods),
  });

  // Stage 3: Eliminate Unit Productions (A -> B where B is a non-terminal)
  const g2 = buildGrammarMeta(start, prods);
  const ntSet2 = new Set(g2.nonTerminals);
  const unitReach = new Map<string, Set<string>>();
  for (const nt of g2.nonTerminals) unitReach.set(nt, new Set([nt]));

  let uChanged = true;
  while (uChanged) {
    uChanged = false;
    for (const p of prods) {
      if (p.rhs.length === 1 && ntSet2.has(p.rhs[0])) {
        const A = p.lhs;
        const B = p.rhs[0];
        const setA = unitReach.get(A)!;
        for (const target of unitReach.get(B) ?? []) {
          if (!setA.has(target)) {
            setA.add(target);
            uChanged = true;
          }
        }
      }
    }
  }

  const nonUnitProds = prods.filter((p) => !(p.rhs.length === 1 && ntSet2.has(p.rhs[0])));
  const noUnits: CfgProduction[] = [];
  for (const [A, targets] of unitReach.entries()) {
    for (const B of targets) {
      for (const p of nonUnitProds) {
        if (p.lhs === B) {
          noUnits.push({ lhs: A, rhs: [...p.rhs] });
        }
      }
    }
  }
  prods = dedupeProductions(noUnits);
  stages.push({
    step: 3,
    title: 'Eliminate Unit Productions',
    description: 'Replaced all unit chains (A ⇒* B) directly with B’s non-unit right-hand sides.',
    grammar: buildGrammarMeta(start, prods),
  });

  // Stage 4: Prune Non-Generating and Unreachable Symbols
  const g3 = buildGrammarMeta(start, prods);
  const ntSet3 = new Set(g3.nonTerminals);
  const generating = new Set<string>(g3.terminals);
  let genChanged = true;
  while (genChanged) {
    genChanged = false;
    for (const p of prods) {
      if (generating.has(p.lhs)) continue;
      if (p.rhs.every((sym) => generating.has(sym) || !ntSet3.has(sym))) {
        generating.add(p.lhs);
        genChanged = true;
      }
    }
  }
  prods = prods.filter(
    (p) => generating.has(p.lhs) && p.rhs.every((sym) => !ntSet3.has(sym) || generating.has(sym))
  );

  const reachable = new Set<string>([start]);
  const rQueue = [start];
  while (rQueue.length > 0) {
    const curr = rQueue.shift()!;
    for (const p of prods) {
      if (p.lhs !== curr) continue;
      for (const sym of p.rhs) {
        if (ntSet3.has(sym) && !reachable.has(sym)) {
          reachable.add(sym);
          rQueue.push(sym);
        }
      }
    }
  }
  prods = dedupeProductions(prods.filter((p) => reachable.has(p.lhs)));
  stages.push({
    step: 4,
    title: 'Prune Useless Symbols',
    description: `Kept only generating and reachable variables from ${start} (${prods.length} rules remaining).`,
    grammar: buildGrammarMeta(start, prods),
  });

  // Stage 5: Isolate Terminals in Long Rules & Binarize RHS of length >= 3
  const g4 = buildGrammarMeta(start, prods);
  const ntSet4 = new Set(g4.nonTerminals);
  const termProxy = new Map<string, string>();
  const finalProds: CfgProduction[] = [];

  const getTermProxy = (term: string): string => {
    const existing = termProxy.get(term);
    if (existing) return existing;
    const safeTag = /^[a-zA-Z0-9]$/.test(term) ? `T_${term}` : `T`;
    const name = freshVar(safeTag);
    termProxy.set(term, name);
    ntSet4.add(name);
    prods.push({ lhs: name, rhs: [term] }); // reserve name in usedNT
    finalProds.push({ lhs: name, rhs: [term] });
    return name;
  };

  // Deduplicate binary helper variables by suffix key for compact CNF
  const binHelper = new Map<string, string>();

  const snapshotStage4 = [...prods];
  for (const p of snapshotStage4) {
    if (p.rhs.length <= 1) {
      finalProds.push({ lhs: p.lhs, rhs: [...p.rhs] });
      continue;
    }

    // Replace terminals with proxy non-terminals
    const replaced = p.rhs.map((sym) => (ntSet4.has(sym) ? sym : getTermProxy(sym)));

    // Binarize right-to-left: A -> X0 X1 ... Xk-1
    let currentLhs = p.lhs;
    for (let i = 0; i < replaced.length - 2; i++) {
      const restKey = replaced.slice(i + 1).join(' ');
      let nextVar = binHelper.get(restKey);
      if (!nextVar) {
        nextVar = freshVar('X');
        binHelper.set(restKey, nextVar);
        ntSet4.add(nextVar);
        prods.push({ lhs: nextVar, rhs: [] }); // reserve name
      }
      finalProds.push({ lhs: currentLhs, rhs: [replaced[i], nextVar] });
      currentLhs = nextVar;
    }
    finalProds.push({
      lhs: currentLhs,
      rhs: [replaced[replaced.length - 2], replaced[replaced.length - 1]],
    });
  }

  const cnf = buildGrammarMeta(start, finalProds);
  stages.push({
    step: 5,
    title: 'Binarize & Isolate Terminals (CNF)',
    description: `Final Chomsky Normal Form: ${cnf.nonTerminals.length} variables, ${cnf.productions.length} rules (every rule is strictly A → BC, A → a, or ${start} → ε).`,
    grammar: cnf,
  });

  return { cnf, stages };
}

/**
 * CYK Bottom-Up Dynamic Programming Parser on a CNF grammar.
 * Returns the complete n × n triangular DP matrix plus reconstructed binary parse trees.
 */
export function runCyk(cnf: CfgGrammar, rawInput: string, maxTrees = 5): CykResult {
  const tokens = tokenizeCfgInput(rawInput, cnf);
  const n = tokens.length;

  if (n === 0) {
    const acceptsEps = cnf.productions.some(
      (p) => p.lhs === cnf.startSymbol && p.rhs.length === 0
    );
    const trees: ParseTreeNode[] = acceptsEps
      ? [
          {
            id: 'cyk_eps_root',
            symbol: cnf.startSymbol,
            isTerminal: false,
            spanStart: 0,
            spanEnd: 0,
            children: [
              {
                id: 'cyk_eps_leaf',
                symbol: EPSILON,
                isTerminal: true,
                spanStart: 0,
                spanEnd: 0,
                children: [],
              },
            ],
          },
        ]
      : [];
    return { accepted: acceptsEps, tokens: [], table: [], trees };
  }

  // Index unary (A -> a) and binary (A -> B C) rules
  const unaryByTerm = new Map<string, string[]>();
  const binaryByPair = new Map<string, string[]>();
  for (const p of cnf.productions) {
    if (p.rhs.length === 1) {
      const list = unaryByTerm.get(p.rhs[0]) ?? [];
      list.push(p.lhs);
      unaryByTerm.set(p.rhs[0], list);
    } else if (p.rhs.length === 2) {
      const key = `${p.rhs[0]} ${p.rhs[1]}`;
      const list = binaryByPair.get(key) ?? [];
      list.push(p.lhs);
      binaryByPair.set(key, list);
    }
  }

  // tableMap[len - 1][start] = Map<NT, CykCellEntry>
  const tableMap: Map<string, CykCellEntry>[][] = Array.from({ length: n }, (_, lenIdx) =>
    Array.from({ length: n - lenIdx }, () => new Map())
  );

  // Base row: length 1
  for (let i = 0; i < n; i++) {
    const tok = tokens[i];
    const lhsList = unaryByTerm.get(tok) ?? [];
    for (const A of lhsList) {
      tableMap[0][i].set(A, { symbol: A, splits: [] });
    }
  }

  // DP rows: length 2 .. n
  for (let len = 2; len <= n; len++) {
    for (let start = 0; start <= n - len; start++) {
      const cell = tableMap[len - 1][start];
      for (let split = 1; split < len; split++) {
        const leftCell = tableMap[split - 1][start];
        const rightCell = tableMap[len - split - 1][start + split];
        if (leftCell.size === 0 || rightCell.size === 0) continue;

        for (const B of leftCell.keys()) {
          for (const C of rightCell.keys()) {
            const parents = binaryByPair.get(`${B} ${C}`);
            if (!parents) continue;
            for (const A of parents) {
              let entry = cell.get(A);
              if (!entry) {
                entry = { symbol: A, splits: [] };
                cell.set(A, entry);
              }
              entry.splits.push({ k: split, left: B, right: C });
            }
          }
        }
      }
    }
  }

  const table: CykCellEntry[][][] = tableMap.map((row) =>
    row.map((cell) => Array.from(cell.values()))
  );

  const accepted = tableMap[n - 1][0].has(cnf.startSymbol);
  const trees: ParseTreeNode[] = [];
  let nodeSeq = 0;

  if (accepted) {
    const buildTrees = (sym: string, start: number, len: number, budget: number): ParseTreeNode[] => {
      if (budget <= 0) return [];
      const entry = tableMap[len - 1][start].get(sym);
      if (!entry) return [];

      if (len === 1) {
        return [
          {
            id: `cyk_${++nodeSeq}`,
            symbol: sym,
            isTerminal: false,
            spanStart: start,
            spanEnd: start + 1,
            children: [
              {
                id: `cyk_${++nodeSeq}`,
                symbol: tokens[start],
                isTerminal: true,
                spanStart: start,
                spanEnd: start + 1,
                children: [],
              },
            ],
          },
        ];
      }

      const out: ParseTreeNode[] = [];
      for (const sp of entry.splits) {
        if (out.length >= budget) break;
        const leftTrees = buildTrees(sp.left, start, sp.k, budget - out.length);
        const rightTrees = buildTrees(sp.right, start + sp.k, len - sp.k, budget - out.length);
        for (const lt of leftTrees) {
          for (const rt of rightTrees) {
            if (out.length >= budget) break;
            out.push({
              id: `cyk_${++nodeSeq}`,
              symbol: sym,
              isTerminal: false,
              spanStart: start,
              spanEnd: start + len,
              children: [lt, rt],
            });
          }
        }
      }
      return out;
    };

    trees.push(...buildTrees(cnf.startSymbol, 0, n, maxTrees));
  }

  return { accepted, tokens, table, trees };
}

/**
 * General Earley Chart Parser operating directly on arbitrary CFGs (left-recursive,
 * nullable/ε-rules, and ambiguous grammars) with multi-tree extraction for ambiguity detection.
 */
export function runEarley(grammar: CfgGrammar, rawInput: string, maxTrees = 5): EarleyResult {
  const tokens = tokenizeCfgInput(rawInput, grammar);
  const n = tokens.length;
  const ntSet = new Set(grammar.nonTerminals);
  const nullable = computeNullable(grammar);

  const prodsByLhs = new Map<string, CfgProduction[]>();
  for (const p of grammar.productions) {
    const list = prodsByLhs.get(p.lhs) ?? [];
    list.push(p);
    prodsByLhs.set(p.lhs, list);
  }

  interface EarleyBP {
    kind: 'scan' | 'complete' | 'nullable';
    prev: EarleyItem;
    child?: EarleyItem;
    token?: string;
    symbol?: string;
  }

  interface EarleyItem {
    lhs: string;
    rhs: string[];
    dot: number;
    origin: number;
    end: number;
    bps: EarleyBP[];
  }

  const chart: Map<string, EarleyItem>[] = Array.from({ length: n + 1 }, () => new Map());
  const queues: EarleyItem[][] = Array.from({ length: n + 1 }, () => []);

  const itemKey = (lhs: string, rhs: string[], dot: number, origin: number) =>
    `${lhs}->${rhs.join(' ')}@${dot}:${origin}`;

  const addItem = (
    pos: number,
    lhs: string,
    rhs: string[],
    dot: number,
    origin: number,
    bp?: EarleyBP
  ): EarleyItem => {
    const key = itemKey(lhs, rhs, dot, origin);
    const existing = chart[pos].get(key);
    if (existing) {
      if (bp) {
        // Avoid duplicate identical backpointers
        const dup = existing.bps.some(
          (b) => b.kind === bp.kind && b.prev === bp.prev && b.child === bp.child
        );
        if (!dup && existing.bps.length < 16) existing.bps.push(bp);
      }
      return existing;
    }
    const item: EarleyItem = { lhs, rhs, dot, origin, end: pos, bps: bp ? [bp] : [] };
    chart[pos].set(key, item);
    queues[pos].push(item);
    return item;
  };

  // Seed start symbol productions at chart[0]
  for (const p of prodsByLhs.get(grammar.startSymbol) ?? []) {
    addItem(0, p.lhs, p.rhs, 0, 0);
  }

  for (let pos = 0; pos <= n; pos++) {
    const predictedAtPos = new Set<string>();
    const queue = queues[pos];

    for (let qi = 0; qi < queue.length; qi++) {
      const item = queue[qi];

      if (item.dot < item.rhs.length) {
        const nextSym = item.rhs[item.dot];
        if (ntSet.has(nextSym)) {
          // Predictor
          if (!predictedAtPos.has(nextSym)) {
            predictedAtPos.add(nextSym);
            for (const p of prodsByLhs.get(nextSym) ?? []) {
              addItem(pos, p.lhs, p.rhs, 0, pos);
            }
          }
          // Aycock-Horspool nullable fast-advance (handles ε-rules without missing completions)
          if (nullable.has(nextSym)) {
            addItem(pos, item.lhs, item.rhs, item.dot + 1, item.origin, {
              kind: 'nullable',
              prev: item,
              symbol: nextSym,
            });
          }
        } else if (pos < n && tokens[pos] === nextSym) {
          // Scanner
          addItem(pos + 1, item.lhs, item.rhs, item.dot + 1, item.origin, {
            kind: 'scan',
            prev: item,
            token: nextSym,
          });
        }
      } else {
        // Completer
        const originItems = Array.from(chart[item.origin].values());
        for (const waiting of originItems) {
          if (waiting.dot < waiting.rhs.length && waiting.rhs[waiting.dot] === item.lhs) {
            addItem(pos, waiting.lhs, waiting.rhs, waiting.dot + 1, waiting.origin, {
              kind: 'complete',
              prev: waiting,
              child: item,
            });
          }
        }
      }
    }
  }

  const completedStarts = Array.from(chart[n].values()).filter(
    (it) => it.lhs === grammar.startSymbol && it.dot === it.rhs.length && it.origin === 0
  );

  const accepted = completedStarts.length > 0;
  const trees: ParseTreeNode[] = [];
  let nodeSeq = 0;

  if (accepted) {
    // Build a true shortest nullable derivation tree for symbol `sym` (never skipping indirect A -> B -> ε chains!)
    const buildNullableTree = (
      sym: string,
      at: number,
      seen: Set<string> = new Set()
    ): ParseTreeNode => {
      const rules = prodsByLhs.get(sym) ?? [];
      // Prefer direct A -> ε if present
      if (rules.some((r) => r.rhs.length === 0) || seen.has(sym)) {
        return {
          id: `e_${++nodeSeq}`,
          symbol: sym,
          isTerminal: false,
          spanStart: at,
          spanEnd: at,
          children: [
            {
              id: `e_${++nodeSeq}`,
              symbol: EPSILON,
              isTerminal: true,
              spanStart: at,
              spanEnd: at,
              children: [],
            },
          ],
        };
      }
      // Otherwise pick a nullable production A -> B1 ... Bk without cycling
      const nextSeen = new Set(seen);
      nextSeen.add(sym);
      const nullableRule = rules.find(
        (r) => r.rhs.length > 0 && r.rhs.every((s) => nullable.has(s) && !nextSeen.has(s))
      );
      if (!nullableRule) {
        return {
          id: `e_${++nodeSeq}`,
          symbol: sym,
          isTerminal: false,
          spanStart: at,
          spanEnd: at,
          children: [
            {
              id: `e_${++nodeSeq}`,
              symbol: EPSILON,
              isTerminal: true,
              spanStart: at,
              spanEnd: at,
              children: [],
            },
          ],
        };
      }
      return {
        id: `e_${++nodeSeq}`,
        symbol: sym,
        isTerminal: false,
        spanStart: at,
        spanEnd: at,
        children: nullableRule.rhs.map((childSym) => buildNullableTree(childSym, at, nextSeen)),
      };
    };

    // Reconstruct child lists for an EarleyItem using backpointers with cycle protection
    const expandItem = (
      item: EarleyItem,
      visiting: Set<string>,
      budget: number
    ): ParseTreeNode[] => {
      if (budget <= 0) return [];
      const visitKey = `${item.lhs}:${item.rhs.join(' ')}:${item.origin}-${item.end}`;
      if (visiting.has(visitKey)) return [];
      visiting.add(visitKey);

      const childSeqs = collectChildren(item, visiting, budget);
      visiting.delete(visitKey);

      const out: ParseTreeNode[] = [];
      for (const kids of childSeqs) {
        if (out.length >= budget) break;
        const normalizedKids =
          kids.length === 0
            ? [
                {
                  id: `e_${++nodeSeq}`,
                  symbol: EPSILON,
                  isTerminal: true,
                  spanStart: item.origin,
                  spanEnd: item.end,
                  children: [],
                },
              ]
            : kids;
        out.push({
          id: `e_${++nodeSeq}`,
          symbol: item.lhs,
          isTerminal: false,
          spanStart: item.origin,
          spanEnd: item.end,
          children: normalizedKids,
        });
      }
      return out;
    };

    const collectChildren = (
      item: EarleyItem,
      visiting: Set<string>,
      budget: number
    ): ParseTreeNode[][] => {
      if (item.dot === 0) return [[]];
      const out: ParseTreeNode[][] = [];

      // If a real `complete` backpointer exists for the same (prev, end) zero-width span, prefer it over the `nullable` fast-advance shortcut
      const completedZeroWidthPrev = new Set(
        item.bps
          .filter((b) => b.kind === 'complete' && b.child && b.child.origin === b.child.end)
          .map((b) => b.prev)
      );

      for (const bp of item.bps) {
        if (out.length >= budget) break;
        if (bp.kind === 'nullable' && completedZeroWidthPrev.has(bp.prev)) continue;
        const prefixes = collectChildren(bp.prev, visiting, budget - out.length);
        if (bp.kind === 'scan') {
          for (const pref of prefixes) {
            if (out.length >= budget) break;
            out.push([
              ...pref,
              {
                id: `e_${++nodeSeq}`,
                symbol: bp.token!,
                isTerminal: true,
                spanStart: item.end - 1,
                spanEnd: item.end,
                children: [],
              },
            ]);
          }
        } else if (bp.kind === 'nullable') {
          for (const pref of prefixes) {
            if (out.length >= budget) break;
            out.push([...pref, buildNullableTree(bp.symbol!, item.end)]);
          }
        } else if (bp.kind === 'complete' && bp.child) {
          const subTrees = expandItem(bp.child, visiting, budget - out.length);
          for (const pref of prefixes) {
            for (const sub of subTrees) {
              if (out.length >= budget) break;
              out.push([...pref, sub]);
            }
          }
        }
      }
      return out;
    };

    // Deduplicate structurally identical parse trees (nullable fast-advance + completion can yield the same tree)
    const treeSignature = (t: ParseTreeNode): string =>
      `${t.symbol}(${t.children.map(treeSignature).join(',')})`;
    const seenSigs = new Set<string>();

    for (const startItem of completedStarts) {
      if (trees.length >= maxTrees) break;
      const built = expandItem(startItem, new Set(), maxTrees - trees.length + 2);
      for (const tr of built) {
        const sig = treeSignature(tr);
        if (!seenSigs.has(sig) && trees.length < maxTrees) {
          seenSigs.add(sig);
          trees.push(tr);
        }
      }
    }
  }

  return {
    accepted,
    ambiguous: trees.length > 1,
    tokens,
    trees,
  };
}

/**
 * Convert a Context-Free Grammar into an equivalent 3-state Pushdown Automaton (Sipser construction):
 * - q_start --ε, ε→S--> q_loop (uses Statecraft's existing bottom-of-stack sentinel '$')
 * - q_loop  --ε, A→α--> q_loop for every production A → α
 * - q_loop  --a, a→ε--> q_loop for every terminal a
 * - q_loop  --ε, $→$--> q_accept
 */
export function convertCfgToPda(grammar: CfgGrammar, defaultInput = ''): AutomatonMachine {
  const states: StateNode[] = [
    { id: 'q_start', label: 'q0', x: 200, y: 280, isInitial: true, isAccept: false },
    { id: 'q_loop', label: 'q_loop', x: 470, y: 280, isInitial: false, isAccept: false },
    { id: 'q_acc', label: 'q_acc', x: 740, y: 280, isInitial: false, isAccept: true },
  ];

  const transitions: TransitionEdge[] = [
    {
      id: 'cp_init',
      from: 'q_start',
      to: 'q_loop',
      symbols: [EPSILON],
      pop: EPSILON,
      push: grammar.startSymbol,
    },
  ];

  let tid = 1;
  for (const p of grammar.productions) {
    // Push RHS so leftmost symbol lands on top of stack; use space separator if any symbol is multi-char
    const needsSpace = p.rhs.some((sym) => sym.length > 1);
    const pushStr = p.rhs.length === 0 ? EPSILON : p.rhs.join(needsSpace ? ' ' : '');
    transitions.push({
      id: `cp_rule_${tid++}`,
      from: 'q_loop',
      to: 'q_loop',
      symbols: [EPSILON],
      pop: p.lhs,
      push: pushStr,
    });
  }

  for (const term of grammar.terminals) {
    transitions.push({
      id: `cp_term_${tid++}`,
      from: 'q_loop',
      to: 'q_loop',
      symbols: [term],
      pop: term,
      push: EPSILON,
    });
  }

  transitions.push({
    id: 'cp_accept',
    from: 'q_loop',
    to: 'q_acc',
    symbols: [EPSILON],
    pop: '$',
    push: '$',
  });

  return autoLayoutMachine({
    id: `cfg_pda_${Date.now()}`,
    name: `PDA from CFG (${grammar.startSymbol})`,
    type: 'PDA',
    description: `Equivalent 3-state Pushdown Automaton constructed from CFG start symbol ${grammar.startSymbol}.`,
    defaultInput,
    states,
    transitions,
  });
}

/**
 * Convert a Pushdown Automaton into an equivalent Context-Free Grammar via Sipser's standard-form
 * normalization (splitting replace & multi-symbol push edges into atomic push-1 / pop-1 steps)
 * followed by the triple-variable A_{p,q} construction and useless-symbol pruning.
 */
export function convertPdaToCfg(pda: AutomatonMachine): CfgGrammar {
  const startState = pda.states.find((s) => s.isInitial) ?? pda.states[0];
  const acceptStates = pda.states.filter((s) => s.isAccept);
  if (!startState || acceptStates.length === 0) {
    return buildGrammarMeta('S', []);
  }

  // Collect multi-character stack symbols declared by `pop` (or space-separated `push`) so single-char pushes like "aSb" still split per character
  const multiCharSyms = Array.from(
    new Set(
      pda.transitions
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
    if (multiCharSyms.length === 0) return trimmed.split('');
    const out: string[] = [];
    let pos = 0;
    while (pos < trimmed.length) {
      let matched: string | null = null;
      for (const sym of multiCharSyms) {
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

  interface NormEdge {
    from: string;
    to: string;
    sym: string; // EPSILON or terminal
    pop: string; // EPSILON or single stack symbol
    push: string; // EPSILON or single stack symbol
  }

  const labelById = new Map<string, string>();
  for (const s of pda.states) labelById.set(s.id, s.label);
  const stateIds: string[] = pda.states.map((s) => s.id);
  let auxCounter = 0;
  const addAuxState = (): string => {
    const id = `__aux_${++auxCounter}`;
    stateIds.push(id);
    labelById.set(id, `m${auxCounter}`);
    return id;
  };

  const normEdges: NormEdge[] = [];
  for (const t of pda.transitions) {
    const popRaw = (t.pop ?? EPSILON).trim();
    const hasPop = !isEpsilonSymbol(popRaw);
    const pushTokens = tokenizePush(t.push ?? EPSILON);

    for (const rawSym of t.symbols) {
      const sym = isEpsilonSymbol(rawSym) ? EPSILON : rawSym;

      // Special bottom-of-stack sentinel check ($ -> $) preserves empty stack above $
      if (popRaw === '$' && pushTokens.length === 1 && pushTokens[0] === '$') {
        normEdges.push({ from: t.from, to: t.to, sym, pop: EPSILON, push: EPSILON });
        continue;
      }

      if (!hasPop && pushTokens.length === 0) {
        normEdges.push({ from: t.from, to: t.to, sym, pop: EPSILON, push: EPSILON });
      } else if (hasPop && pushTokens.length === 0) {
        normEdges.push({ from: t.from, to: t.to, sym, pop: popRaw, push: EPSILON });
      } else if (!hasPop && pushTokens.length === 1) {
        normEdges.push({ from: t.from, to: t.to, sym, pop: EPSILON, push: pushTokens[0] });
      } else {
        // Decompose replace (pop + push) and multi-symbol push (pushed right-to-left onto stack)
        let curState = t.from;
        let curSym = sym;

        if (hasPop) {
          const mid = addAuxState();
          normEdges.push({ from: curState, to: mid, sym: curSym, pop: popRaw, push: EPSILON });
          curState = mid;
          curSym = EPSILON;
        }

        // Push right-to-left so pushTokens[0] ends up on top of the stack
        for (let k = pushTokens.length - 1; k >= 0; k--) {
          const isLast = k === 0;
          const nextState = isLast ? t.to : addAuxState();
          normEdges.push({
            from: curState,
            to: nextState,
            sym: curSym,
            pop: EPSILON,
            push: pushTokens[k],
          });
          curState = nextState;
          curSym = EPSILON;
        }
      }
    }
  }

  const varName = (p: string, q: string) => `A_${labelById.get(p) ?? p}_${labelById.get(q) ?? q}`;
  const prods: CfgProduction[] = [];

  // S -> A_{q0, q_acc} for every accept state
  for (const acc of acceptStates) {
    prods.push({ lhs: 'S', rhs: [varName(startState.id, acc.id)] });
  }

  // Reflexive rules: A_{p, p} -> ε
  for (const p of stateIds) {
    prods.push({ lhs: varName(p, p), rhs: [] });
  }

  // Classify atomic normalized edges
  const pushEdges = normEdges.filter((e) => e.pop === EPSILON && e.push !== EPSILON);
  const popEdges = normEdges.filter((e) => e.pop !== EPSILON && e.push === EPSILON);
  const noopEdges = normEdges.filter((e) => e.pop === EPSILON && e.push === EPSILON);

  for (const e of noopEdges) {
    prods.push({
      lhs: varName(e.from, e.to),
      rhs: e.sym === EPSILON ? [] : [e.sym],
    });
  }

  for (const pu of pushEdges) {
    for (const po of popEdges) {
      if (pu.push !== po.pop) continue;
      const rhs: string[] = [];
      if (pu.sym !== EPSILON) rhs.push(pu.sym);
      rhs.push(varName(pu.to, po.from));
      if (po.sym !== EPSILON) rhs.push(po.sym);
      prods.push({ lhs: varName(pu.from, po.to), rhs });
    }
  }

  // Transitive split rules: A_{p, q} -> A_{p, r} A_{r, q}
  // Include r === p (or r === q) whenever A_{r, r} has non-empty productions so balanced loops at p or q compose cleanly!
  const hasNonTrivialSelfLoop = new Set<string>();
  for (const pr of prods) {
    if (pr.rhs.length > 0 && pr.lhs.startsWith('A_')) {
      hasNonTrivialSelfLoop.add(pr.lhs);
    }
  }
  for (const p of stateIds) {
    for (const q of stateIds) {
      for (const r of stateIds) {
        if (r === p && !hasNonTrivialSelfLoop.has(varName(p, p))) continue;
        if (r === q && !hasNonTrivialSelfLoop.has(varName(q, q))) continue;
        prods.push({ lhs: varName(p, q), rhs: [varName(p, r), varName(r, q)] });
      }
    }
  }

  // Prune non-generating & unreachable rules so the resulting grammar is clean and concise!
  const raw = buildGrammarMeta('S', prods);
  const ntSet = new Set(raw.nonTerminals);

  const generating = new Set<string>(raw.terminals);
  let ch = true;
  while (ch) {
    ch = false;
    for (const p of raw.productions) {
      if (generating.has(p.lhs)) continue;
      if (p.rhs.every((sym) => !ntSet.has(sym) || generating.has(sym))) {
        generating.add(p.lhs);
        ch = true;
      }
    }
  }

  const genProds = raw.productions.filter(
    (p) => generating.has(p.lhs) && p.rhs.every((sym) => !ntSet.has(sym) || generating.has(sym))
  );

  const reachable = new Set<string>(['S']);
  const q = ['S'];
  while (q.length > 0) {
    const curr = q.shift()!;
    for (const p of genProds) {
      if (p.lhs !== curr) continue;
      for (const sym of p.rhs) {
        if (ntSet.has(sym) && !reachable.has(sym)) {
          reachable.add(sym);
          q.push(sym);
        }
      }
    }
  }

  return buildGrammarMeta(
    'S',
    genProds.filter((p) => reachable.has(p.lhs))
  );
}
