import { describe, expect, it } from 'vitest';
import { EXAMPLE_MACHINES } from '../examples';
import { decodeSharedMachine, encodeSharedMachine } from '../../lib/shareCodec';

describe('Share Codec v2 (DFA, NFA, eNFA, PDA, Mealy, Moore, TM)', () => {
  it('round-trips every built-in example cleanly including Mealy and Moore outputs', () => {
    for (const m of EXAMPLE_MACHINES) {
      const token = encodeSharedMachine(m, m.defaultInput);
      const decoded = decodeSharedMachine(token);
      expect(decoded).not.toBeNull();
      expect(decoded!.type).toBe(m.type);
      expect(decoded!.states.length).toBe(m.states.length);
      expect(decoded!.transitions.length).toBe(m.transitions.length);

      if (m.type === 'Moore') {
        expect(decoded!.states.map((s) => s.output)).toEqual(m.states.map((s) => s.output));
      }
      if (m.type === 'Mealy') {
        expect(decoded!.transitions.map((t) => t.output)).toEqual(m.transitions.map((t) => t.output));
      }
    }
  });

  it('round-trips a multi-tape Turing Machine with isReject and tmRules', () => {
    const tm = {
      id: 'tm-test',
      name: '2-Tape TM',
      type: 'TM' as const,
      defaultInput: 'abba',
      tapeCount: 2 as const,
      blankSymbol: '␣',
      states: [
        { id: 'q0', label: 'q0', x: 100, y: 200, isInitial: true, isAccept: false },
        { id: 'qa', label: 'qa', x: 300, y: 200, isInitial: false, isAccept: true },
        { id: 'qr', label: 'qr', x: 300, y: 340, isInitial: false, isAccept: false, isReject: true },
      ],
      transitions: [
        {
          id: 't1',
          from: 'q0',
          to: 'qa',
          symbols: ['a'],
          tmRules: [
            { read: 'a', write: 'a', move: 'R' as const },
            { read: '␣', write: 'a', move: 'R' as const },
          ],
        },
      ],
    };

    const token = encodeSharedMachine(tm, 'abba');
    const decoded = decodeSharedMachine(token);
    expect(decoded).not.toBeNull();
    expect(decoded!.type).toBe('TM');
    expect(decoded!.tapeCount).toBe(2);
    expect(decoded!.states[2].isReject).toBe(true);
    expect(decoded!.transitions[0].tmRules).toEqual(tm.transitions[0].tmRules);
  });
});
