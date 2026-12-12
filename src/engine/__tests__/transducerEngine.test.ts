import { describe, expect, it } from 'vitest';
import { EXAMPLE_MACHINES } from '../examples';
import { simulateMachine, validateMachineStructure, runBatchTests, formatTransitionLabel } from '../automataEngine';
import { convertMealyToMoore, convertMooreToMealy } from '../transducerEngine';

function allBinaryStringsUpTo(maxLen: number): string[] {
  const out: string[] = [''];
  let layer: string[] = [''];
  for (let len = 1; len <= maxLen; len++) {
    const next: string[] = [];
    for (const s of layer) {
      next.push(s + '0', s + '1');
    }
    out.push(...next);
    layer = next;
  }
  return out;
}

describe('Mealy & Moore Transducer Engine', () => {
  const twosComp = EXAMPLE_MACHINES.find((m) => m.id === 'mealy-twos-complement')!;
  const mealy01 = EXAMPLE_MACHINES.find((m) => m.id === 'mealy-01-detector')!;
  const moore11 = EXAMPLE_MACHINES.find((m) => m.id === 'moore-11-detector')!;

  it('validates all built-in Mealy and Moore examples with zero warnings', () => {
    expect(validateMachineStructure(twosComp)).toEqual([]);
    expect(validateMachineStructure(mealy01)).toEqual([]);
    expect(validateMachineStructure(moore11)).toEqual([]);
  });

  it("computes Binary 2's Complement (Mealy) accurately", () => {
    const steps = simulateMachine(twosComp, '00101');
    expect(steps.length).toBe(6);
    expect(steps[0].outputSoFar).toBe('');
    expect(steps[steps.length - 1].status).toBe('accepted');
    expect(steps[steps.length - 1].outputSoFar).toBe('00110');

    const batch = runBatchTests(twosComp, twosComp.sampleTests ?? []);
    expect(batch.every((r) => r.accepted && r.output === r.expectedOutput)).toBe(true);
  });

  it('computes "01" Pattern Detector (Mealy) accurately', () => {
    const steps = simulateMachine(mealy01, '10101101');
    expect(steps[steps.length - 1].outputSoFar).toBe('00101001');
    expect(steps[steps.length - 1].status).toBe('accepted');
  });

  it('computes "11" Sequence Detector (Moore) with |w|+1 output length', () => {
    const steps = simulateMachine(moore11, '0110111');
    expect(steps[0].outputProduced).toBe('0');
    expect(steps[0].outputSoFar).toBe('0');
    expect(steps[steps.length - 1].outputSoFar).toBe('00010011');
    expect(steps[steps.length - 1].outputSoFar?.length).toBe('0110111'.length + 1);

    // Empty string still emits λ(q0)
    const emptySteps = simulateMachine(moore11, '');
    expect(emptySteps.length).toBe(1);
    expect(emptySteps[0].status).toBe('accepted');
    expect(emptySteps[0].outputSoFar).toBe('0');
  });

  it('converts Moore -> Mealy preserving λ(q0) + out_mealy(w) === out_moore(w) across all binary strings up to length 7', () => {
    const mealyFromMoore = convertMooreToMealy(moore11);
    expect(mealyFromMoore.type).toBe('Mealy');
    expect(validateMachineStructure(mealyFromMoore)).toEqual([]);

    const initOut = moore11.states.find((s) => s.isInitial)?.output ?? '';
    for (const w of allBinaryStringsUpTo(7)) {
      const mSteps = simulateMachine(moore11, w);
      const ySteps = simulateMachine(mealyFromMoore, w);
      expect(initOut + (ySteps[ySteps.length - 1].outputSoFar ?? '')).toBe(
        mSteps[mSteps.length - 1].outputSoFar
      );
    }
  });

  it('converts Mealy -> Moore preserving exact out_moore(w) === out_mealy(w) across all binary strings up to length 7', () => {
    for (const source of [twosComp, mealy01]) {
      const mooreFromMealy = convertMealyToMoore(source);
      expect(mooreFromMealy.type).toBe('Moore');

      for (const w of allBinaryStringsUpTo(7)) {
        const ySteps = simulateMachine(source, w);
        const mSteps = simulateMachine(mooreFromMealy, w);
        expect(mSteps[mSteps.length - 1].outputSoFar).toBe(
          ySteps[ySteps.length - 1].outputSoFar
        );
        expect(mSteps[mSteps.length - 1].status).toBe('accepted');
      }
    }
  });

  it('halts with rejected status when encountering an undefined symbol in a transducer', () => {
    const steps = simulateMachine(mealy01, '01x0');
    const last = steps[steps.length - 1];
    expect(last.status).toBe('rejected');
    expect(last.haltedReason).toBe('no-transition');
    expect(last.outputSoFar).toBe('01');
  });

  it('formats Mealy and TM edge labels cleanly', () => {
    expect(formatTransitionLabel(mealy01.transitions[3], 'Mealy')).toBe('1 / 1');
    expect(
      formatTransitionLabel(
        {
          id: 'tm1',
          from: 'q0',
          to: 'q1',
          symbols: ['0'],
          tmRules: [{ read: '0', write: '1', move: 'R' }],
        },
        'TM'
      )
    ).toBe('0→1,R');
  });
});
