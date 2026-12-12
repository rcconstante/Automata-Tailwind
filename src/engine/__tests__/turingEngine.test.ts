import { describe, expect, it } from 'vitest';
import { EXAMPLE_MACHINES } from '../examples';
import { runBatchTests, simulateMachine, validateMachineStructure } from '../automataEngine';
import { simulateTuringMachine } from '../turingEngine';
import { AutomatonMachine } from '../types';

describe('Single-Tape & Multi-Tape Turing Machine Engine', () => {
  const binInc = EXAMPLE_MACHINES.find((m) => m.id === 'tm-binary-increment')!;
  const tm0n1n = EXAMPLE_MACHINES.find((m) => m.id === 'tm-0n1n')!;
  const pal2Tape = EXAMPLE_MACHINES.find((m) => m.id === 'tm-2tape-palindrome')!;

  it('validates all built-in TM examples with zero warnings', () => {
    expect(validateMachineStructure(binInc)).toEqual([]);
    expect(validateMachineStructure(tm0n1n)).toEqual([]);
    expect(validateMachineStructure(pal2Tape)).toEqual([]);
  });

  it('computes Binary Incrementer (+1) accurately including carry overflow across negative index', () => {
    const res1011 = simulateMachine(binInc, '1011');
    expect(res1011[res1011.length - 1].status).toBe('accepted');
    expect(res1011[res1011.length - 1].outputSoFar).toBe('1100');

    // Overflow: 111 -> 1000 (writes '1' at index -1!)
    const res111 = simulateMachine(binInc, '111');
    expect(res111[res111.length - 1].status).toBe('accepted');
    expect(res111[res111.length - 1].outputSoFar).toBe('1000');

    const batch = runBatchTests(binInc, binInc.sampleTests ?? []);
    expect(batch.every((r) => r.accepted && r.output === r.expectedOutput)).toBe(true);
  });

  it('decides 0^n1^n accurately on accept and reject inputs', () => {
    const batch = runBatchTests(tm0n1n, tm0n1n.sampleTests ?? []);
    for (const r of batch) {
      expect(r.accepted).toBe(r.expected);
    }
  });

  it('decides palindromes on 2-Tape TM for even, odd, single-char, empty, and non-palindromes', () => {
    const batch = runBatchTests(pal2Tape, pal2Tape.sampleTests ?? []);
    for (const r of batch) {
      expect(r.accepted).toBe(r.expected);
    }
    const steps = simulateMachine(pal2Tape, 'abba');
    expect(steps[0].tapes?.length).toBe(2);
    expect(steps[steps.length - 1].status).toBe('accepted');
  });

  it('detects exact infinite cycles cleanly without hanging', () => {
    const looper: AutomatonMachine = {
      id: 'tm-loop',
      name: 'Oscillator Loop',
      type: 'TM',
      tapeCount: 1,
      blankSymbol: '␣',
      defaultInput: '0',
      states: [
        { id: 'q0', label: 'q0', x: 100, y: 100, isInitial: true, isAccept: false },
        { id: 'q1', label: 'q1', x: 260, y: 100, isInitial: false, isAccept: false },
      ],
      transitions: [
        { id: 'l1', from: 'q0', to: 'q1', symbols: ['0'], tmRules: [{ read: '0', write: '0', move: 'R' }] },
        { id: 'l2', from: 'q1', to: 'q0', symbols: ['␣'], tmRules: [{ read: '␣', write: '␣', move: 'L' }] },
      ],
    };

    const steps = simulateTuringMachine(looper, '0', 200);
    const last = steps[steps.length - 1];
    expect(last.status).toBe('rejected');
    expect(last.haltedReason).toBe('cycle');
    expect(steps.length).toBeLessThan(10);
  });

  it('stops cleanly at maxSteps guard on diverging infinite tape growth', () => {
    const grower: AutomatonMachine = {
      id: 'tm-grow',
      name: 'Infinite Right Writer',
      type: 'TM',
      tapeCount: 1,
      blankSymbol: '␣',
      defaultInput: '1',
      states: [{ id: 'q0', label: 'q0', x: 100, y: 100, isInitial: true, isAccept: false }],
      transitions: [
        { id: 'g1', from: 'q0', to: 'q0', symbols: ['*'], tmRules: [{ read: '*', write: '1', move: 'R' }] },
      ],
    };

    const steps = simulateTuringMachine(grower, '1', 50);
    const last = steps[steps.length - 1];
    expect(last.status).toBe('halted');
    expect(last.haltedReason).toBe('step-limit');
    expect(steps.length).toBe(51);
  });
});
