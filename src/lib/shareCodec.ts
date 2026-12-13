import LZString from 'lz-string';
import {
  AutomatonMachine,
  MachineType,
  StateNode,
  TMTapeRule,
  TransitionEdge,
} from '@/engine/types';
import { compileRegexToMachine } from '@/engine/regexEngine';

const TYPE_TO_CODE: Record<MachineType, number> = {
  DFA: 0,
  NFA: 1,
  eNFA: 2,
  PDA: 3,
  TM: 4,
  Mealy: 5,
  Moore: 6,
};

const CODE_TO_TYPE: MachineType[] = ['DFA', 'NFA', 'eNFA', 'PDA', 'TM', 'Mealy', 'Moore'];

type PackedStateV1 = [label: string, x: number, y: number, flags: number];
type PackedStateV2 = [label: string, x: number, y: number, flags: number, output?: string];

type PackedEdgeV1 =
  | [fromIdx: number, toIdx: number, symbolsCsv: string]
  | [fromIdx: number, toIdx: number, symbolsCsv: string, pop: string, push: string];

type PackedEdgeV2 =
  | [fromIdx: number, toIdx: number, symbolsCsv: string]
  | [fromIdx: number, toIdx: number, symbolsCsv: string, extra: string]
  | [fromIdx: number, toIdx: number, symbolsCsv: string, pop: string, push: string];

type PackedMachineV1 = [
  version: 1,
  typeCode: number,
  name: string,
  defaultInput: string,
  states: PackedStateV1[],
  edges: PackedEdgeV1[],
  regex?: string
];

type PackedMachineV2 = [
  version: 2,
  typeCode: number,
  name: string,
  defaultInput: string,
  states: PackedStateV2[],
  edges: PackedEdgeV2[],
  meta?: { regex?: string; tapeCount?: 1 | 2 | 3; blankSymbol?: string }
];

type PackedRegexFast = [typeCode: 0 | 1 | 2, regex: string, defaultInput: string];

function isUnmodifiedRegexMachine(machine: AutomatonMachine): boolean {
  if (
    !machine.regex ||
    (machine.type !== 'DFA' && machine.type !== 'NFA' && machine.type !== 'eNFA')
  ) {
    return false;
  }
  try {
    const fresh = compileRegexToMachine(machine.regex, machine.type);
    if (
      fresh.states.length !== machine.states.length ||
      fresh.transitions.length !== machine.transitions.length
    ) {
      return false;
    }
    const idToIdxFresh = new Map(fresh.states.map((s, i) => [s.id, i]));
    const idToIdxCur = new Map(machine.states.map((s, i) => [s.id, i]));
    for (let i = 0; i < fresh.states.length; i++) {
      if (
        fresh.states[i].label !== machine.states[i].label ||
        fresh.states[i].isInitial !== machine.states[i].isInitial ||
        fresh.states[i].isAccept !== machine.states[i].isAccept
      ) {
        return false;
      }
    }
    const edgeSig = (edges: TransitionEdge[], idMap: Map<string, number>) =>
      edges
        .map((e) => `${idMap.get(e.from)}->${idMap.get(e.to)}:${[...e.symbols].sort().join(',')}`)
        .sort()
        .join('|');
    if (edgeSig(fresh.transitions, idToIdxFresh) !== edgeSig(machine.transitions, idToIdxCur)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function serializeTmRules(rules?: TMTapeRule[]): string {
  if (!rules || rules.length === 0) return '';
  return rules.map((r) => `${r.read}\t${r.write}\t${r.move}`).join('\n');
}

function deserializeTmRules(raw: string): TMTapeRule[] {
  if (!raw) return [];
  return raw.split('\n').map((line) => {
    const [read = '␣', write = '␣', move = 'R'] = line.split('\t');
    const dir = move === 'L' || move === 'S' ? move : 'R';
    return { read, write, move: dir };
  });
}

/**
 * Encodes an automaton into an ultra-compact URL-safe token using LZ compression.
 * - Unmodified regex-built finite automata use the tiny `r.` fast-path (~40–100 chars).
 * - Custom / edited automata (DFA, NFA, eNFA, PDA, TM, Mealy, Moore) pack coordinates,
 *   bit-flags, outputs, and TM/PDA rules into v2 positional tuples compressed with `lz-string`.
 */
export function encodeSharedMachine(machine: AutomatonMachine, currentInput: string): string {
  if (isUnmodifiedRegexMachine(machine) && machine.regex) {
    const typeCode = TYPE_TO_CODE[machine.type] as 0 | 1 | 2;
    const fastPayload: PackedRegexFast = [typeCode, machine.regex, currentInput];
    return `r.${LZString.compressToEncodedURIComponent(JSON.stringify(fastPayload))}`;
  }

  const indexById = new Map<string, number>();
  const states: PackedStateV2[] = machine.states.map((s, idx) => {
    indexById.set(s.id, idx);
    const flags = (s.isInitial ? 1 : 0) | (s.isAccept ? 2 : 0) | (s.isReject ? 4 : 0);
    return s.output !== undefined
      ? [s.label, Math.round(s.x), Math.round(s.y), flags, s.output]
      : [s.label, Math.round(s.x), Math.round(s.y), flags];
  });

  const edges: PackedEdgeV2[] = [];
  for (const t of machine.transitions) {
    const fromIdx = indexById.get(t.from);
    const toIdx = indexById.get(t.to);
    if (fromIdx === undefined || toIdx === undefined) continue;
    const symCsv = t.symbols.join(',');
    if (machine.type === 'PDA') {
      edges.push([fromIdx, toIdx, symCsv, t.pop ?? 'ε', t.push ?? 'ε']);
    } else if (machine.type === 'Mealy') {
      edges.push([fromIdx, toIdx, symCsv, t.output ?? '']);
    } else if (machine.type === 'TM') {
      edges.push([fromIdx, toIdx, symCsv, serializeTmRules(t.tmRules)]);
    } else {
      edges.push([fromIdx, toIdx, symCsv]);
    }
  }

  const meta: { regex?: string; tapeCount?: 1 | 2 | 3; blankSymbol?: string } = {};
  if (machine.regex) meta.regex = machine.regex;
  if (machine.tapeCount && machine.tapeCount !== 1) meta.tapeCount = machine.tapeCount;
  if (machine.blankSymbol && machine.blankSymbol !== '␣') meta.blankSymbol = machine.blankSymbol;

  const packed: PackedMachineV2 =
    Object.keys(meta).length > 0
      ? [2, TYPE_TO_CODE[machine.type] ?? 0, machine.name, currentInput, states, edges, meta]
      : [2, TYPE_TO_CODE[machine.type] ?? 0, machine.name, currentInput, states, edges];

  return `m.${LZString.compressToEncodedURIComponent(JSON.stringify(packed))}`;
}

/** Decodes a compact `?s=...` share token (both v1 and v2) back into a full AutomatonMachine. */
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
      const parsed = JSON.parse(raw) as PackedMachineV1 | PackedMachineV2;
      if (!Array.isArray(parsed) || (parsed[0] !== 1 && parsed[0] !== 2)) return null;

      const version = parsed[0];
      const typeCode = parsed[1];
      const name = parsed[2];
      const defaultInput = parsed[3];
      const packedStates = parsed[4];
      const packedEdges = parsed[5];
      const type = CODE_TO_TYPE[typeCode] ?? 'DFA';

      const states: StateNode[] = packedStates.map((st, idx) => {
        const [label, x, y, flags] = st;
        const output = version === 2 && st.length >= 5 ? (st as PackedStateV2)[4] : undefined;
        return {
          id: `q${idx}`,
          label,
          x,
          y,
          isInitial: Boolean(flags & 1),
          isAccept: Boolean(flags & 2),
          ...(flags & 4 ? { isReject: true } : {}),
          ...(output !== undefined ? { output } : {}),
        };
      });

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
        } else if (type === 'Mealy' && edge.length >= 4) {
          base.output = edge[3];
        } else if (type === 'TM' && edge.length >= 4) {
          base.tmRules = deserializeTmRules(edge[3]);
        }
        return base;
      });

      const meta = version === 2 ? (parsed as PackedMachineV2)[6] : undefined;
      const regex = version === 1 ? (parsed as PackedMachineV1)[6] : meta?.regex;

      return {
        id: `shared_${Date.now()}`,
        name: name || 'Shared Automaton',
        type,
        defaultInput: defaultInput ?? '',
        ...(regex ? { regex } : {}),
        ...(meta?.tapeCount ? { tapeCount: meta.tapeCount } : {}),
        ...(meta?.blankSymbol ? { blankSymbol: meta.blankSymbol } : {}),
        states,
        transitions,
      };
    }
  } catch {
    return null;
  }
  return null;
}
