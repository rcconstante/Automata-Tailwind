import { describe, expect, it } from 'vitest';
import { EXAMPLE_MACHINES } from '../examples';
import { compileRegexToMachine } from '../regexEngine';
import {
  analyzeLanguageProperties,
  checkLanguageEquivalence,
  complementDfa,
  dfaToRegex,
  productDfa,
  reverseAutomaton,
} from '../languageOpsEngine';

describe('Formal Language Operations & Equivalence Checker', () => {
  const even01 = EXAMPLE_MACHINES.find((m) => m.id === 'even-0s-1s')!;
  const ends01 = EXAMPLE_MACHINES.find((m) => m.id === 'ends-with-01')!;
  const containsAba = EXAMPLE_MACHINES.find((m) => m.id === 'contains-aba')!;

  it('proves equivalence between hand-drawn NFAs/DFAs and compiled regexes', () => {
    const regexEnds01 = compileRegexToMachine('(0+1)*01', 'DFA');
    const report = checkLanguageEquivalence(ends01, regexEnds01);
    expect(report.equivalent).toBe(true);
    expect(report.counterexample).toBeNull();
    expect(report.firstSubsetOfSecond).toBe(true);
    expect(report.secondSubsetOfFirst).toBe(true);

    const regexAba = compileRegexToMachine('(a+b)*aba(a+b)*', 'DFA');
    expect(checkLanguageEquivalence(containsAba, regexAba).equivalent).toBe(true);
  });

  it('finds the exact shortest counterexample when two languages differ', () => {
    const m1 = compileRegexToMachine('(a+b)*aba(a+b)*', 'DFA'); // contains aba
    const m2 = compileRegexToMachine('(a+b)*ab(a+b)*', 'DFA');  // contains ab
    const report = checkLanguageEquivalence(m1, m2);
    expect(report.equivalent).toBe(false);
    expect(report.counterexample).toBe('ab');
    expect(report.acceptedByFirst).toBe(false);
    expect(report.acceptedBySecond).toBe(true);
    expect(report.firstSubsetOfSecond).toBe(true);  // contains "aba" ⊆ contains "ab"
    expect(report.secondSubsetOfFirst).toBe(false);
  });

  it("satisfies Boolean Algebra & De Morgan's Laws: ¬(A ∪ B) ≡ ¬A ∩ ¬B and ¬(¬A) ≡ A", () => {
    const A = compileRegexToMachine('(0+1)*01', 'DFA');
    const B = compileRegexToMachine('1(0+1)*', 'DFA');

    // Double complement: ¬(¬A) ≡ A
    const doubleComp = complementDfa(complementDfa(A));
    expect(checkLanguageEquivalence(A, doubleComp).equivalent).toBe(true);

    // De Morgan: ¬(A ∪ B) ≡ ¬A ∩ ¬B
    const lhs = complementDfa(productDfa(A, B, 'union'), ['0', '1']);
    const rhs = productDfa(complementDfa(A, ['0', '1']), complementDfa(B, ['0', '1']), 'intersection');
    expect(checkLanguageEquivalence(lhs, rhs).equivalent).toBe(true);

    // Difference: A \ B ≡ A ∩ ¬B
    const diff = productDfa(A, B, 'difference');
    const interComp = productDfa(A, complementDfa(B, ['0', '1']), 'intersection');
    expect(checkLanguageEquivalence(diff, interComp).equivalent).toBe(true);
  });

  it('computes Reversal accurately: rev((0+1)*01) ≡ 10(0+1)*', () => {
    const rev = reverseAutomaton(ends01);
    const expected = compileRegexToMachine('10(0+1)*', 'DFA');
    expect(checkLanguageEquivalence(rev, expected).equivalent).toBe(true);
  });

  it('analyzes Emptiness, Universality, and Finiteness / Infiniteness accurately', () => {
    const empty = productDfa(
      compileRegexToMachine('a', 'DFA'),
      compileRegexToMachine('b', 'DFA'),
      'intersection'
    );
    const emptyProps = analyzeLanguageProperties(empty);
    expect(emptyProps.isEmpty).toBe(true);
    expect(emptyProps.isInfinite).toBe(false);
    expect(emptyProps.shortestAccepted).toBeNull();

    const finite = compileRegexToMachine('ab+ba+aba', 'DFA');
    const finiteProps = analyzeLanguageProperties(finite);
    expect(finiteProps.isEmpty).toBe(false);
    expect(finiteProps.isInfinite).toBe(false);
    expect(finiteProps.isUniversal).toBe(false);
    expect(finiteProps.shortestAccepted).toBe('ab');

    const universal = compileRegexToMachine('(a+b)*', 'DFA');
    const univProps = analyzeLanguageProperties(universal);
    expect(univProps.isEmpty).toBe(false);
    expect(univProps.isUniversal).toBe(true);
    expect(univProps.isInfinite).toBe(true);
    expect(univProps.shortestRejected).toBeNull();
  });

  it('extracts equivalent RegEx from DFAs via GNFA State Elimination (round-trip equivalence)', () => {
    const cases = [
      even01,
      ends01,
      containsAba,
      compileRegexToMachine('a*b(a+bb)*', 'DFA'),
      compileRegexToMachine('(00+11)*', 'DFA'),
      compileRegexToMachine('ab+ba', 'DFA'),
    ];

    for (const machine of cases) {
      const { regex, isEmptyLanguage } = dfaToRegex(machine);
      expect(isEmptyLanguage).toBe(false);
      expect(regex.length).toBeGreaterThan(0);
      const recompiled = compileRegexToMachine(regex, 'DFA');
      const eq = checkLanguageEquivalence(machine, recompiled);
      expect(eq.equivalent).toBe(true);
    }
  });
});
