import { describe, expect, it } from 'vitest';
import {
  convertEnfaToNfa,
  convertNfaToDfa,
  EPSILON,
  findShortestAcceptedString,
  minimizeDfa,
  runBatchTests,
  simulateMachine,
  validateMachineStructure,
} from '../automataEngine';
import { compileRegexToMachine } from '../regexEngine';
import { EXAMPLE_MACHINES } from '../examples';
import {
  analyzeLanguageProperties,
  checkLanguageEquivalence,
  complementDfa,
  dfaToRegex,
  productDfa,
  reverseAutomaton,
} from '../languageOpsEngine';
import {
  convertMealyToMoore,
  convertMooreToMealy,
  simulateTransducer,
} from '../transducerEngine';
import { BLANK, simulateTuringMachine } from '../turingEngine';
import {
  buildMinimizationWalkthrough,
  buildSubsetWalkthrough,
  buildThompsonWalkthrough,
} from '../walkthroughEngine';
import {
  CFG_PRESETS,
  convertCfgToCnf,
  convertCfgToPda,
  convertPdaToCfg,
  parseCfg,
  runCyk,
  runEarley,
} from '../cfgEngine';
import { decodeSharedMachine, encodeSharedMachine } from '../../lib/shareCodec';
import { exportMachineToDot, exportMachineToLatexTikz } from '../../lib/exporters';
import { AutomatonMachine } from '../types';

function accepts(m: AutomatonMachine, input: string): boolean {
  const steps = simulateMachine(m, input);
  return steps[steps.length - 1].status === 'accepted';
}

describe('Full Pre-Mobile Mathematical & Feature Audit', () => {
  it('passes 100% of sampleTests on every built-in EXAMPLE_MACHINES entry', () => {
    for (const ex of EXAMPLE_MACHINES) {
      if (!ex.sampleTests || ex.sampleTests.length === 0) continue;
      const results = runBatchTests(ex, ex.sampleTests);
      for (const r of results) {
        if (r.expectedOutput !== undefined) {
          expect(r.output, `${ex.id} on "${r.input}"`).toBe(r.expectedOutput);
          expect(r.accepted, `${ex.id} accepted on "${r.input}"`).toBe(true);
        } else if (r.expected !== undefined) {
          expect(r.accepted, `${ex.id} on "${r.input}"`).toBe(r.expected);
        }
      }
    }
  });

  it('minimizes incomplete DFAs with explicit dead states to true Myhill-Nerode minimum', () => {
    // q0 -a-> q1(accept), q0 -b-> q_dead(loop a,b); q1 has NO outgoing transitions (missing = dead)
    const partialWithDead: AutomatonMachine = {
      id: 'partial-dead',
      name: 'Partial+Dead',
      type: 'DFA',
      defaultInput: 'a',
      states: [
        { id: 'q0', label: 'q0', x: 0, y: 0, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 100, y: 0, isInitial: false, isAccept: true },
        { id: 'q2', label: 'q2', x: 200, y: 0, isInitial: false, isAccept: false },
        { id: 'q3', label: 'q3', x: 300, y: 0, isInitial: false, isAccept: false },
      ],
      transitions: [
        { id: 't1', from: 'q0', to: 'q1', symbols: ['a'] },
        { id: 't2', from: 'q0', to: 'q2', symbols: ['b'] },
        { id: 't3', from: 'q2', to: 'q3', symbols: ['a', 'b'] },
        { id: 't4', from: 'q3', to: 'q3', symbols: ['a', 'b'] },
      ],
    };

    const min = minimizeDfa(partialWithDead);
    // q2 and q3 are both dead traps and MUST merge into a single equivalence class (total 3 states: q0, q1, dead)
    expect(min.states.length).toBe(3);
    expect(checkLanguageEquivalence(partialWithDead, min).equivalent).toBe(true);
  });

  it('finds empty string via ε-closure in findShortestAcceptedString', () => {
    const epsOnly: AutomatonMachine = {
      id: 'eps-only',
      name: 'Eps Only',
      type: 'eNFA',
      defaultInput: '',
      states: [
        { id: 'q0', label: 'q0', x: 0, y: 0, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 100, y: 0, isInitial: false, isAccept: true },
      ],
      transitions: [{ id: 't1', from: 'q0', to: 'q1', symbols: [EPSILON] }],
    };
    expect(findShortestAcceptedString(epsOnly)).toBe('');
  });

  it('preserves exact language across ε-NFA -> NFA -> DFA -> MinDFA -> GNFA RegEx -> DFA round-trips', () => {
    const patterns = [
      'ε',
      'a+ab*',
      '((a?)?)*',
      '(0+1)*01',
      '(a+b)*aba(a+b)*',
      '(00+11)*(01+10)(00+11)*',
    ];

    for (const pat of patterns) {
      const enfa = compileRegexToMachine(pat, 'eNFA');
      const nfa = convertEnfaToNfa(enfa);
      const dfa = convertNfaToDfa(nfa);
      const min = minimizeDfa(dfa);

      expect(checkLanguageEquivalence(enfa, nfa).equivalent, `${pat} enfa==nfa`).toBe(true);
      expect(checkLanguageEquivalence(nfa, dfa).equivalent, `${pat} nfa==dfa`).toBe(true);
      expect(checkLanguageEquivalence(dfa, min).equivalent, `${pat} dfa==min`).toBe(true);

      const { regex, isEmptyLanguage } = dfaToRegex(min);
      expect(isEmptyLanguage).toBe(false);
      const roundtrip = compileRegexToMachine(regex, 'DFA');
      expect(
        checkLanguageEquivalence(min, roundtrip).equivalent,
        `${pat} GNFA round-trip via "${regex}"`
      ).toBe(true);
    }
  });

  it('satisfies Boolean algebra & reversal identities (De Morgan, Double Complement, Double Reversal, SymDiff)', () => {
    const A = compileRegexToMachine('(a+b)*ab', 'DFA');
    const B = compileRegexToMachine('a(a+b)*a', 'DFA');

    // Double complement: ¬(¬A) = A
    expect(checkLanguageEquivalence(A, complementDfa(complementDfa(A))).equivalent).toBe(true);

    // Double reversal: (Aᴿ)ᴿ = A
    expect(checkLanguageEquivalence(A, reverseAutomaton(reverseAutomaton(A))).equivalent).toBe(true);

    // De Morgan: ¬(A ∪ B) = ¬A ∩ ¬B
    const lhs = complementDfa(productDfa(A, B, 'union'), ['a', 'b']);
    const rhs = productDfa(complementDfa(A, ['a', 'b']), complementDfa(B, ['a', 'b']), 'intersection');
    expect(checkLanguageEquivalence(lhs, rhs).equivalent).toBe(true);

    // Symmetric difference: A Δ B = (A \ B) ∪ (B \ A)
    const sym = productDfa(A, B, 'symdiff');
    const unionDiff = productDfa(
      productDfa(A, B, 'difference'),
      productDfa(B, A, 'difference'),
      'union'
    );
    expect(checkLanguageEquivalence(sym, unionDiff).equivalent).toBe(true);

    // Empty & Universal properties
    const emptyMachine = productDfa(A, complementDfa(A, ['a', 'b']), 'intersection');
    const emptyProps = analyzeLanguageProperties(emptyMachine);
    expect(emptyProps.isEmpty).toBe(true);
    expect(emptyProps.isUniversal).toBe(false);
    expect(dfaToRegex(emptyMachine).isEmptyLanguage).toBe(true);

    const univMachine = productDfa(A, complementDfa(A, ['a', 'b']), 'union');
    const univProps = analyzeLanguageProperties(univMachine);
    expect(univProps.isEmpty).toBe(false);
    expect(univProps.isUniversal).toBe(true);
    expect(univProps.isInfinite).toBe(true);
  });

  it('normalizes ε outputs in Mealy <-> Moore conversions without duplicating states', () => {
    const mealyWithEps: AutomatonMachine = {
      id: 'mealy-eps',
      name: 'Mealy Eps',
      type: 'Mealy',
      defaultInput: '010',
      states: [{ id: 'q0', label: 'q0', x: 200, y: 200, isInitial: true, isAccept: false }],
      transitions: [
        { id: 't1', from: 'q0', to: 'q0', symbols: ['0'], output: EPSILON },
        { id: 't2', from: 'q0', to: 'q0', symbols: ['1'], output: 'X' },
      ],
    };

    const moore = convertMealyToMoore(mealyWithEps);
    // Should create ONLY 2 states: (q0, '') and (q0, 'X'), NOT a duplicate (q0, 'ε')
    expect(moore.states.length).toBe(2);

    const inputs = ['', '0', '1', '01', '10', '0110', '000', '111'];
    for (const w of inputs) {
      const mOut = simulateTransducer(mealyWithEps, w).slice(-1)[0].outputSoFar;
      const moOut = simulateTransducer(moore, w).slice(-1)[0].outputSoFar;
      expect(moOut, `Mealy->Moore on "${w}"`).toBe(mOut);
    }

    // Moore -> Mealy preserves exact output modulo initial state output
    const backMealy = convertMooreToMealy(moore);
    for (const w of inputs) {
      const moOut = simulateTransducer(moore, w).slice(-1)[0].outputSoFar;
      const bmOut = simulateTransducer(backMealy, w).slice(-1)[0].outputSoFar;
      expect(bmOut, `Moore->Mealy on "${w}"`).toBe(moOut);
    }
  });

  it('preserves internal blank cells in Turing Machine input (space, _, ␣)', () => {
    // Simple TM that scans right across '1's, crosses one blank cell, and accepts on '1'
    const tm: AutomatonMachine = {
      id: 'tm-blank-gap',
      name: 'Blank Gap',
      type: 'TM',
      tapeCount: 1,
      blankSymbol: BLANK,
      defaultInput: '11 1',
      states: [
        { id: 'q0', label: 'q0', x: 0, y: 0, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 100, y: 0, isInitial: false, isAccept: false },
        { id: 'q2', label: 'q2', x: 200, y: 0, isInitial: false, isAccept: true },
      ],
      transitions: [
        { id: 't1', from: 'q0', to: 'q0', symbols: ['1'], tmRules: [{ read: '1', write: '1', move: 'R' }] },
        { id: 't2', from: 'q0', to: 'q1', symbols: [BLANK], tmRules: [{ read: BLANK, write: BLANK, move: 'R' }] },
        { id: 't3', from: 'q1', to: 'q2', symbols: ['1'], tmRules: [{ read: '1', write: '1', move: 'S' }] },
      ],
    };

    expect(simulateTuringMachine(tm, '11 1').slice(-1)[0].status).toBe('accepted');
    expect(simulateTuringMachine(tm, '11_1').slice(-1)[0].status).toBe('accepted');
    expect(simulateTuringMachine(tm, `11${BLANK}1`).slice(-1)[0].status).toBe('accepted');
    expect(simulateTuringMachine(tm, '111').slice(-1)[0].status).toBe('rejected');
  });

  it('ensures Walkthrough engines match exact target languages and label initial class q0', () => {
    const th = buildThompsonWalkthrough('(a+b)*ab?');
    const expected = compileRegexToMachine('(a+b)*ab?', 'DFA');
    expect(checkLanguageEquivalence(th.finalMachine, expected).equivalent).toBe(true);

    const sub = buildSubsetWalkthrough(th.finalMachine);
    expect(checkLanguageEquivalence(sub.finalMachine, expected).equivalent).toBe(true);

    // Even-zeros DFA has accepting initial state; minimization walkthrough must still label initial class q0
    const evenZeros = EXAMPLE_MACHINES.find((m) => m.id === 'even-0s-1s')!;
    const minWt = buildMinimizationWalkthrough(evenZeros);
    const initState = minWt.finalMachine.states.find((s) => s.isInitial)!;
    expect(initState.label).toBe('q0');
    expect(checkLanguageEquivalence(minWt.finalMachine, evenZeros).equivalent).toBe(true);
  });

  it('does NOT falsely flag unambiguous indirect nullable grammars as ambiguous in Earley', () => {
    const { grammar } = parseCfg('S -> A a\nA -> B\nB -> ε');
    expect(grammar).toBeDefined();
    const res = runEarley(grammar!, 'a', 5);
    expect(res.accepted).toBe(true);
    expect(res.ambiguous).toBe(false);
    expect(res.trees.length).toBe(1);
    // Exact derivation S -> A(B(ε)) a
    expect(res.trees[0].children[0].symbol).toBe('A');
    expect(res.trees[0].children[0].children[0].symbol).toBe('B');
    expect(res.trees[0].children[0].children[0].children[0].symbol).toBe(EPSILON);
  });

  it('runs multi-char nonterminal CFGs cleanly through CFG -> PDA -> simulateMachine', () => {
    // Convert Arithmetic preset to CNF (creating multi-char nonterminals like S0, T, X1) then to PDA!
    const { grammar } = parseCfg(CFG_PRESETS[1].source); // S -> a S b | a b
    const { cnf } = convertCfgToCnf(grammar!);
    const pdaFromCnf = convertCfgToPda(cnf, 'aabb');
    expect(accepts(pdaFromCnf, 'ab')).toBe(true);
    expect(accepts(pdaFromCnf, 'aabb')).toBe(true);
    expect(accepts(pdaFromCnf, 'aaabbb')).toBe(true);
    expect(accepts(pdaFromCnf, 'aab')).toBe(false);
  });

  it('supports full CFG -> PDA -> CFG round-trip AND single-state Dyck loop PDAs in convertPdaToCfg', () => {
    // 1. Single-state loop PDA for Dyck language (()) & ()()
    const dyckPda: AutomatonMachine = {
      id: 'dyck-pda',
      name: 'Dyck PDA',
      type: 'PDA',
      defaultInput: '()()',
      states: [
        { id: 'q0', label: 'q0', x: 0, y: 0, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 100, y: 0, isInitial: false, isAccept: true },
      ],
      transitions: [
        { id: 't1', from: 'q0', to: 'q0', symbols: ['('], pop: EPSILON, push: '(' },
        { id: 't2', from: 'q0', to: 'q0', symbols: [')'], pop: '(', push: EPSILON },
        { id: 't3', from: 'q0', to: 'q1', symbols: [EPSILON], pop: '$', push: '$' },
      ],
    };
    const dyckCfg = convertPdaToCfg(dyckPda);
    expect(runEarley(dyckCfg, '').accepted).toBe(true);
    expect(runEarley(dyckCfg, '()').accepted).toBe(true);
    expect(runEarley(dyckCfg, '(())').accepted).toBe(true);
    expect(runEarley(dyckCfg, '()()').accepted).toBe(true);
    expect(runEarley(dyckCfg, '(()())').accepted).toBe(true);
    expect(runEarley(dyckCfg, '(()').accepted).toBe(false);
    expect(runEarley(dyckCfg, ')(').accepted).toBe(false);

    // 2. CFG -> PDA (with replace/multi-push edges!) -> CFG round-trip
    const { grammar } = parseCfg('S -> a S b | a b');
    const pda = convertCfgToPda(grammar!, 'aabb');
    const roundtripCfg = convertPdaToCfg(pda);
    const { cnf: rtCnf } = convertCfgToCnf(roundtripCfg);

    for (const w of ['ab', 'aabb', 'aaabbb']) {
      expect(runEarley(roundtripCfg, w).accepted, `Earley roundtrip "${w}"`).toBe(true);
      expect(runCyk(rtCnf, w).accepted, `CYK roundtrip "${w}"`).toBe(true);
    }
    for (const w of ['', 'a', 'b', 'aab', 'abb', 'ba']) {
      expect(runEarley(roundtripCfg, w).accepted, `Earley reject "${w}"`).toBe(false);
      expect(runCyk(rtCnf, w).accepted, `CYK reject "${w}"`).toBe(false);
    }
  });

  it('does not use stale regex fast-path in shareCodec after user edits a transition', () => {
    const compiled = compileRegexToMachine('ab', 'DFA');
    const fastToken = encodeSharedMachine(compiled, 'ab');
    expect(fastToken.startsWith('r.')).toBe(true);

    // Mutate one edge symbol from 'b' -> 'c'
    const edited: AutomatonMachine = {
      ...compiled,
      transitions: compiled.transitions.map((t) =>
        t.symbols.includes('b') ? { ...t, symbols: ['c'] } : t
      ),
    };
    const editedToken = encodeSharedMachine(edited, 'ac');
    expect(editedToken.startsWith('m.')).toBe(true);

    const decoded = decodeSharedMachine(editedToken)!;
    expect(decoded).not.toBeNull();
    expect(accepts(decoded, 'ac')).toBe(true);
    expect(accepts(decoded, 'ab')).toBe(false);
  });

  it('detects missing DFA transitions, unreachable states, and dead states in validateMachineStructure', () => {
    const flawedDfa: AutomatonMachine = {
      id: 'flawed-dfa',
      name: 'Flawed DFA',
      type: 'DFA',
      defaultInput: '0',
      states: [
        { id: 'q0', label: 'q0', x: 0, y: 0, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 100, y: 0, isInitial: false, isAccept: true },
        { id: 'q_dead', label: 'q_dead', x: 200, y: 0, isInitial: false, isAccept: false },
        { id: 'q_unreach', label: 'q_unreach', x: 300, y: 0, isInitial: false, isAccept: false },
      ],
      transitions: [
        { id: 't1', from: 'q0', to: 'q1', symbols: ['0'] },
        { id: 't2', from: 'q0', to: 'q_dead', symbols: ['1'] },
        { id: 't3', from: 'q_dead', to: 'q_dead', symbols: ['0', '1'] },
        // q1 is intentionally missing transitions on '0' and '1'
      ],
    };

    const warnings = validateMachineStructure(flawedDfa);
    expect(warnings.some((w) => w.includes("State q1 is missing a transition on '0'"))).toBe(true);
    expect(warnings.some((w) => w.includes("State q1 is missing a transition on '1'"))).toBe(true);
    expect(warnings.some((w) => w.includes('Unreachable state') && w.includes('q_unreach'))).toBe(true);
    expect(warnings.some((w) => w.includes('Dead state') && w.includes('q_dead'))).toBe(true);
  });

  it('exports valid LaTeX TikZ and Graphviz DOT for every machine type', () => {
    for (const ex of EXAMPLE_MACHINES) {
      const tex = exportMachineToLatexTikz(ex);
      const dot = exportMachineToDot(ex);
      expect(tex).toContain('\\begin{tikzpicture}');
      expect(tex).toContain('\\end{tikzpicture}');
      expect(dot).toContain('digraph');
      expect(dot).toContain('->');
    }
  });
});
