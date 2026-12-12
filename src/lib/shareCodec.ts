import LZString from 'lz-string';
import { AutomatonMachine, MachineType, StateNode, TransitionEdge } from '@/engine/types';
import { compileRegexToMachine } from '@/engine/regexEngine';

const TYPE_TO_CODE: Record<MachineType, number> = {
  DFA: 0,
  NFA: 1,
  eNFA: 2,
  PDA: 3,
};

const CODE_TO_TYPE: MachineType[] = ['DFA', 'NFA', 'eNFA', 'PDA'];

type PackedState = [label: string, x: number, y: number, flags: number];
type PackedEdge =
  | [fromIdx: number, toIdx: number, symbolsCsv: string]
  | [fromIdx: number, toIdx: number, symbolsCsv: string, pop: string, push: string];

type PackedMachine = [
  version: 1,
  typeCode: number,
  name: string,
  defaultInput: string,
  states: PackedState[],
  edges: PackedEdge[],
  regex?: string
];

type PackedRegexFast = [
  typeCode: 0 | 1 | 2,
  regex: string,
  defaultInput: string
];

function isUnmodifiedRegexMachine(machine: AutomatonMachine): boolean {
  if (!machine.regex || machine.type === 'PDA') return false;
  try {
    const fresh = compileRegexToMachine(machine.regex, machine.type);
    if (
      fresh.states.length !== machine.states.length ||
      fresh.transitions.length !== machine.transitions.length
    ) {
      return false;
    }
    for (let i = 0; i < fresh.states.length; i++) {
      if (
        fresh.states[i].label !== machine.states[i].label ||
        fresh.states[i].isInitial !== machine.states[i].isInitial ||
        fresh.states[i].isAccept !== machine.states[i].isAccept
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Encodes an automaton into an ultra-compact URL-safe token using LZ compression.
 * - Unmodified regex-built automata use the tiny `r.` fast-path (~40–100 chars).
 * - Custom / edited automata pack coordinates, bit-flags, and state indices into
 *   positional tuples compressed with `lz-string` (~80–90% shorter than base64 JSON).
 */
export function encodeSharedMachine(machine: AutomatonMachine, currentInput: string): string {
  if (isUnmodifiedRegexMachine(machine) && machine.regex) {
    const typeCode = TYPE_TO_CODE[machine.type] as 0 | 1 | 2;
    const fastPayload: PackedRegexFast = [typeCode, machine.regex, currentInput];
    return `r.${LZString.compressToEncodedURIComponent(JSON.stringify(fastPayload))}`;
  }

  const indexById = new Map<string, number>();
  const states: PackedState[] = machine.states.map((s, idx) => {
    indexById.set(s.id, idx);
    const flags = (s.isInitial ? 1 : 0) | (s.isAccept ? 2 : 0);
    return [s.label, Math.round(s.x), Math.round(s.y), flags];
  });

  const isPda = machine.type === 'PDA';
  const edges: PackedEdge[] = [];
  for (const t of machine.transitions) {
    const fromIdx = indexById.get(t.from);
    const toIdx = indexById.get(t.to);
    if (fromIdx === undefined || toIdx === undefined) continue;
    const symCsv = t.symbols.join(',');
    if (isPda) {
      edges.push([fromIdx, toIdx, symCsv, t.pop ?? 'ε', t.push ?? 'ε']);
    } else {
      edges.push([fromIdx, toIdx, symCsv]);
    }
  }

  const packed: PackedMachine = machine.regex
    ? [1, TYPE_TO_CODE[machine.type] ?? 0, machine.name, currentInput, states, edges, machine.regex]
    : [1, TYPE_TO_CODE[machine.type] ?? 0, machine.name, currentInput, states, edges];

  return `m.${LZString.compressToEncodedURIComponent(JSON.stringify(packed))}`;
}

/** Decodes a compact `?s=...` share token back into a full AutomatonMachine. */
export function decodeSharedMachine(token: string): AutomatonMachine | null {
  try {
    if (token.startsWith('r.')) {
      const raw = LZString.decompressFromEncodedURIComponent(token.slice(2));
      if (!raw) return null;
      const [typeCode, regex, defaultInput] = JSON.parse(raw) as PackedRegexFast;
      const targetType = (CODE_TO_TYPE[typeCode] ?? 'DFA') as 'DFA' | 'NFA' | 'eNFA';
      const compiled = compileRegexToMachine(regex, targetType);
      return {
        ...compiled,
        defaultInput: typeof defaultInput === 'string' ? defaultInput : compiled.defaultInput,
      };
    }

    if (token.startsWith('m.')) {
      const raw = LZString.decompressFromEncodedURIComponent(token.slice(2));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PackedMachine;
      if (!Array.isArray(parsed) || parsed[0] !== 1) return null;
      const [, typeCode, name, defaultInput, packedStates, packedEdges, regex] = parsed;
      const type = CODE_TO_TYPE[typeCode] ?? 'DFA';

      const states: StateNode[] = packedStates.map(([label, x, y, flags], idx) => ({
        id: `q${idx}`,
        label,
        x,
        y,
        isInitial: Boolean(flags & 1),
        isAccept: Boolean(flags & 2),
      }));

      const transitions: TransitionEdge[] = packedEdges.map((edge, idx) => {
        const [fromIdx, toIdx, symCsv] = edge;
        const base: TransitionEdge = {
          id: `t_${idx + 1}`,
          from: `q${fromIdx}`,
          to: `q${toIdx}`,
          symbols: symCsv.split(',').filter(Boolean),
        };
        if (type === 'PDA' && edge.length >= 5) {
          base.pop = edge[3];
          base.push = edge[4];
        }
        return base;
      });

      return {
        id: `shared_${Date.now()}`,
        name: name || 'Shared Automaton',
        type,
        defaultInput: defaultInput ?? '',
        regex,
        states,
        transitions,
      };
    }
  } catch {
    return null;
  }
  return null;
}
