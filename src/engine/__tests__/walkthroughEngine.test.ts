import { describe, expect, it } from 'vitest';
import { EXAMPLE_MACHINES } from '../examples';
import { compileRegexToMachine } from '../regexEngine';
import { checkLanguageEquivalence } from '../languageOpsEngine';
import {
  buildMinimizationWalkthrough,
  buildSubsetWalkthrough,
  buildThompsonWalkthrough,
} from '../walkthroughEngine';

describe('Step-by-Step Animated Conversion Walkthrough Engine', () => {
  it("builds Thompson's Construction walkthrough matching compiled regex language", () => {
    const wt = buildThompsonWalkthrough('(a+b)*aba');
    expect(wt.frames.length).toBeGreaterThanOrEqual(5);
    expect(wt.frames[0].regexHighlight).toBeDefined();
    expect(wt.finalMachine.type).toBe('eNFA');

    const reference = compileRegexToMachine('(a+b)*aba', 'DFA');
    const eq = checkLanguageEquivalence(wt.finalMachine, reference);
    expect(eq.equivalent).toBe(true);
  });

  it('builds Subset Construction walkthrough with live subset table rows matching NFA language', () => {
    const ends01 = EXAMPLE_MACHINES.find((m) => m.id === 'ends-with-01')!;
    const wt = buildSubsetWalkthrough(ends01);
    expect(wt.frames.length).toBeGreaterThanOrEqual(4);
    expect(wt.frames[0].subsetTable?.rows.length).toBe(1);
    expect(wt.finalMachine.type).toBe('DFA');

    const eq = checkLanguageEquivalence(ends01, wt.finalMachine);
    expect(eq.equivalent).toBe(true);
  });

  it('builds DFA Minimization walkthrough splitting redundant states into exact minimal DFA', () => {
    // Non-minimal DFA with redundant equivalent states for (a+b)*aba
    const nonMinDfa = {
      id: 'redundant-dfa',
      name: 'Redundant Ends-in-1 DFA',
      type: 'DFA' as const,
      defaultInput: '0101',
      states: [
        { id: 'q0', label: 'q0', x: 100, y: 200, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 260, y: 120, isInitial: false, isAccept: true },
        { id: 'q2', label: 'q2', x: 260, y: 280, isInitial: false, isAccept: false },
        { id: 'q3', label: 'q3', x: 420, y: 200, isInitial: false, isAccept: true },
      ],
      transitions: [
        { id: 't1', from: 'q0', to: 'q2', symbols: ['0'] },
        { id: 't2', from: 'q0', to: 'q1', symbols: ['1'] },
        { id: 't3', from: 'q1', to: 'q0', symbols: ['0'] },
        { id: 't4', from: 'q1', to: 'q3', symbols: ['1'] },
        { id: 't5', from: 'q2', to: 'q0', symbols: ['0'] },
        { id: 't6', from: 'q2', to: 'q3', symbols: ['1'] },
        { id: 't7', from: 'q3', to: 'q2', symbols: ['0'] },
        { id: 't8', from: 'q3', to: 'q1', symbols: ['1'] },
      ],
    };

    const wt = buildMinimizationWalkthrough(nonMinDfa);
    expect(wt.frames.length).toBeGreaterThanOrEqual(2);
    expect(wt.finalMachine.states.length).toBe(2);
    expect(checkLanguageEquivalence(nonMinDfa, wt.finalMachine).equivalent).toBe(true);
  });
});
