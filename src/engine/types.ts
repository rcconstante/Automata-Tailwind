export type MachineType = 'DFA' | 'NFA' | 'eNFA' | 'PDA' | 'TM' | 'Mealy' | 'Moore';

export type TapeDirection = 'L' | 'R' | 'S';

export interface TMTapeRule {
  /** Tape symbol expected under head ('␣' for blank, '*' for wildcard) */
  read: string;
  /** Tape symbol written ('␣' for blank, '*' to keep unchanged) */
  write: string;
  /** Head movement direction */
  move: TapeDirection;
}

export interface TMTapeSnapshot {
  /** Cells centered around visible window */
  cells: { index: number; symbol: string }[];
  /** Current head cell index */
  head: number;
}

export interface StateNode {
  id: string;
  label: string;
  x: number;
  y: number;
  isInitial: boolean;
  isAccept: boolean;
  /** TM only: explicit halt-reject state */
  isReject?: boolean;
  /** Moore only: output symbol emitted when entering this state */
  output?: string;
}

export interface TransitionEdge {
  id: string;
  from: string;
  to: string;
  /** Input symbols consumed (use 'ε' for epsilon transition) */
  symbols: string[];
  /** PDA only: symbol popped from top of stack ('ε' = none) */
  pop?: string;
  /** PDA only: symbol(s) pushed onto stack ('ε' = none) */
  push?: string;
  /** Mealy only: output symbol(s) emitted when this transition fires */
  output?: string;
  /** TM only: per-tape read/write/move rules (length matches machine.tapeCount) */
  tmRules?: TMTapeRule[];
}

export interface SampleTest {
  input: string;
  expected: boolean;
  /** Optional expected output string for Mealy / Moore / TM transducers */
  expectedOutput?: string;
}

export interface AutomatonMachine {
  id: string;
  name: string;
  type: MachineType;
  description?: string;
  regex?: string;
  states: StateNode[];
  transitions: TransitionEdge[];
  defaultInput: string;
  sampleTests?: SampleTest[];
  /** TM only: number of tapes (default 1) */
  tapeCount?: 1 | 2 | 3;
  /** TM only: blank symbol representation (default '␣') */
  blankSymbol?: string;
}

export type SimulationStatus = 'ready' | 'running' | 'accepted' | 'rejected' | 'halted';

export type HaltedReason = 'accept' | 'reject' | 'no-transition' | 'step-limit' | 'cycle';

export interface SimulationStep {
  stepIndex: number;
  /** The symbol consumed to arrive at this step (null for step 0) */
  symbolRead: string | null;
  /** Alias for visual token label (backwards compatible) */
  consumedSymbol?: string | null;
  /** Active state IDs at this step */
  activeStateIds: string[];
  /** Transition IDs fired to reach this step */
  activeTransitionIds: string[];
  /** Stack snapshot for PDA (top of stack is last element) */
  stack?: string[];
  /** Mealy / Moore: output emitted on this step */
  outputProduced?: string;
  /** Mealy / Moore: cumulative output string produced up to this step */
  outputSoFar?: string;
  /** TM only: tape snapshots for 1..k tapes */
  tapes?: TMTapeSnapshot[];
  /** TM / halting reason */
  haltedReason?: HaltedReason;
  status: SimulationStatus;
  message: string;
  /** Optional concise note for canvas footer */
  note?: string;
}

export interface BatchTestResult {
  input: string;
  accepted: boolean;
  stepsCount: number;
  finalStates: string[];
  expected?: boolean;
  /** Transducer output string when testing Mealy / Moore machines */
  output?: string;
  expectedOutput?: string;
}
