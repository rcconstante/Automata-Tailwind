import { describe, expect, it } from 'vitest';
import {
  CFG_PRESETS,
  convertCfgToCnf,
  convertCfgToPda,
  convertPdaToCfg,
  parseCfg,
  runCyk,
  runEarley,
} from '../cfgEngine';
import { EXAMPLE_MACHINES } from '../examples';
import { simulateMachine } from '../automataEngine';

describe('Context-Free Grammar (CFG), CNF, CYK, Earley & CFG↔PDA Engine', () => {
  it('parses all built-in CFG presets cleanly and enforces strict CNF structural invariants', () => {
    for (const preset of CFG_PRESETS) {
      const { grammar, error } = parseCfg(preset.source);
      expect(error).toBeUndefined();
      expect(grammar).toBeDefined();

      const { cnf, stages } = convertCfgToCnf(grammar!);
      expect(stages.length).toBe(5);

      const ntSet = new Set(cnf.nonTerminals);
      for (const p of cnf.productions) {
        if (p.rhs.length === 0) {
          // Only S0 -> ε is allowed in CNF
          expect(p.lhs).toBe(cnf.startSymbol);
        } else if (p.rhs.length === 1) {
          // Unary rule must be A -> terminal
          expect(ntSet.has(p.rhs[0])).toBe(false);
        } else {
          // Binary rule must be A -> B C (both non-terminals)
          expect(p.rhs.length).toBe(2);
          expect(ntSet.has(p.rhs[0])).toBe(true);
          expect(ntSet.has(p.rhs[1])).toBe(true);
        }
      }
    }
  });

  it('agrees 100% between CYK (on CNF) and Earley (on original CFG) for Balanced a^n b^n and Palindromes', () => {
    const anbn = parseCfg('S -> a S b | a b').grammar!;
    const { cnf: anbnCnf } = convertCfgToCnf(anbn);

    const anbnCases: [string, boolean][] = [
      ['ab', true],
      ['aabb', true],
      ['aaabbb', true],
      ['', false],
      ['a', false],
      ['aab', false],
      ['abb', false],
      ['abab', false],
    ];

    for (const [w, expected] of anbnCases) {
      const cyk = runCyk(anbnCnf, w);
      const earley = runEarley(anbn, w);
      expect(cyk.accepted).toBe(expected);
      expect(earley.accepted).toBe(expected);
      if (expected) {
        expect(cyk.trees.length).toBeGreaterThanOrEqual(1);
        expect(earley.trees.length).toBeGreaterThanOrEqual(1);
      }
    }

    const pal = parseCfg('S -> 0 S 0 | 1 S 1 | 0 | 1 | ε').grammar!;
    const { cnf: palCnf } = convertCfgToCnf(pal);
    for (const [w, expected] of [
      ['', true],
      ['0', true],
      ['11', true],
      ['0110', true],
      ['10101', true],
      ['01', false],
      ['0111', false],
    ] as [string, boolean][]) {
      expect(runCyk(palCnf, w).accepted).toBe(expected);
      expect(runEarley(pal, w).accepted).toBe(expected);
    }
  });

  it('detects grammar ambiguity via Earley multi-tree extraction on E -> E + E | E * E | ( E ) | n', () => {
    const arith = parseCfg('E -> E + E | E * E | ( E ) | n').grammar!;
    const res = runEarley(arith, 'n+n*n', 5);
    expect(res.accepted).toBe(true);
    expect(res.ambiguous).toBe(true);
    expect(res.trees.length).toBe(2);
  });

  it('converts CFG -> PDA and PDA -> CFG preserving language membership on a^n b^n', () => {
    const anbn = parseCfg('S -> a S b | a b').grammar!;
    const pda = convertCfgToPda(anbn, 'aabb');
    expect(pda.type).toBe('PDA');

    // Verify PDA accepts ab, aabb and rejects aab, abb
    const checkPda = (s: string) => {
      const steps = simulateMachine(pda, s);
      return steps[steps.length - 1].status === 'accepted';
    };
    expect(checkPda('ab')).toBe(true);
    expect(checkPda('aabb')).toBe(true);
    expect(checkPda('aab')).toBe(false);
    expect(checkPda('abb')).toBe(false);

    // Reverse direction: convert Statecraft's built-in PDA a^n b^n -> CFG and verify with Earley!
    const builtinPda = EXAMPLE_MACHINES.find((m) => m.id === 'pda-anbn')!;
    const cfgFromPda = convertPdaToCfg(builtinPda);
    expect(runEarley(cfgFromPda, 'ab').accepted).toBe(true);
    expect(runEarley(cfgFromPda, 'aabb').accepted).toBe(true);
    expect(runEarley(cfgFromPda, 'aaabbb').accepted).toBe(true);
    expect(runEarley(cfgFromPda, 'aab').accepted).toBe(false);
    expect(runEarley(cfgFromPda, 'abab').accepted).toBe(false);
  });
});
