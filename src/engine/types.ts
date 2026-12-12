export type MachineType = 'DFA' | 'NFA' | 'eNFA' | 'PDA';

export interface StateNode {
  id: string;
  label: string;
  x: number;
  y: number;
  isInitial: boolean;
  isAccept: boolean;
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
}

export interface SampleTest {
  input: string;
  expected: boolean;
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
}

export type SimulationStatus = 'ready' | 'running' | 'accepted' | 'rejected';

export interface SimulationStep {
  stepIndex: number;
  /** The symbol consumed to arrive at this step (null for step 0) */
  symbolRead: string | null;
  /** Active state IDs at this step */
  activeStateIds: string[];
  /** Transition IDs fired to reach this step */
  activeTransitionIds: string[];
  /** Stack snapshot for PDA (top of stack is last element) */
  stack?: string[];
  status: SimulationStatus;
  message: string;
}

export interface BatchTestResult {
  input: string;
  accepted: boolean;
  stepsCount: number;
  finalStates: string[];
  expected?: boolean;
}
