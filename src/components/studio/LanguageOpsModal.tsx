import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDataTransferHorizontalIcon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  PlayIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { AutomatonMachine } from '../../engine/types';
import { compileRegexToMachine, validateRegexSyntax } from '../../engine/regexEngine';
import {
  analyzeLanguageProperties,
  BinaryLanguageOp,
  checkLanguageEquivalence,
  complementDfa,
  dfaToRegex,
  isRegularFiniteAutomaton,
  productDfa,
  reverseAutomaton,
} from '../../engine/languageOpsEngine';

interface LanguageOpsModalProps {
  open: boolean;
  onClose: () => void;
  activeMachine: AutomatonMachine;
  workspaceMachines: AutomatonMachine[];
  onOpenMachine: (machine: AutomatonMachine, toast: string) => void;
  onTraceCounterexample: (input: string) => void;
  onNotify: (msg: string) => void;
}

export const LanguageOpsModal: React.FC<LanguageOpsModalProps> = ({
  open,
  onClose,
  activeMachine,
  workspaceMachines,
  onOpenMachine,
  onTraceCounterexample,
  onNotify,
}) => {
  const peerMachines = useMemo(
    () =>
      workspaceMachines.filter(
        (m) => m.id !== activeMachine.id && isRegularFiniteAutomaton(m.type)
      ),
    [workspaceMachines, activeMachine.id]
  );

  const [compareSource, setCompareSource] = useState<'tab' | 'regex'>(
    peerMachines.length > 0 ? 'tab' : 'regex'
  );
  const [selectedPeerId, setSelectedPeerId] = useState<string>(peerMachines[0]?.id ?? '');
  const [compareRegex, setCompareRegex] = useState<string>(activeMachine.regex || '(a+b)*aba(a+b)*');
  const [extractedRegex, setExtractedRegex] = useState<string | null>(null);

  useEffect(() => {
    setExtractedRegex(null);
  }, [activeMachine.id, open]);

  const isRegular = isRegularFiniteAutomaton(activeMachine.type);

  const propsA = useMemo(() => {
    if (!open || !isRegular) return null;
    try {
      return analyzeLanguageProperties(activeMachine);
    } catch {
      return null;
    }
  }, [open, isRegular, activeMachine]);

  const compareValidation = useMemo(() => validateRegexSyntax(compareRegex), [compareRegex]);

  const machineB: AutomatonMachine | null = useMemo(() => {
    if (!open || !isRegular) return null;
    if (compareSource === 'tab') {
      return peerMachines.find((m) => m.id === selectedPeerId) ?? peerMachines[0] ?? null;
    }
    if (!compareValidation.valid) return null;
    try {
      return compileRegexToMachine(compareRegex.trim(), 'DFA');
    } catch {
      return null;
    }
  }, [open, isRegular, compareSource, peerMachines, selectedPeerId, compareValidation.valid, compareRegex]);

  const equivalence = useMemo(() => {
    if (!open || !isRegular || !machineB) return null;
    try {
      return checkLanguageEquivalence(activeMachine, machineB);
    } catch {
      return null;
    }
  }, [open, isRegular, activeMachine, machineB]);

  if (!open) return null;

  const handleBinaryOp = (op: BinaryLanguageOp, label: string) => {
    if (!machineB) return;
    try {
      const res = productDfa(activeMachine, machineB, op);
      onOpenMachine(res, `Computed ${label} (${res.states.length} states).`);
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const handleExtractRegex = () => {
    try {
      const { regex } = dfaToRegex(activeMachine);
      setExtractedRegex(regex);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not extract regex.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <AppIcon icon={ArrowDataTransferHorizontalIcon} size={17} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Formal Language Operations &amp; Equivalence
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prove equivalence with shortest counterexamples, combine DFAs, or extract RegEx.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {!isRegular ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              Regular language operations and equivalence proofs apply to <strong>DFA</strong>,{' '}
              <strong>NFA</strong>, and <strong>ε-NFA</strong> machines. Switch to a regular automaton tab to analyze it.
            </div>
          ) : (
            <>
              {/* Machine A Properties & Unary Operations */}
              <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 dark:bg-teal-600 text-white font-mono text-[10px] font-bold">
                      A
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {activeMachine.name}
                    </span>
                  </div>
                  {propsA && (
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                        Σ = {'{'}
                        {propsA.alphabet.join(', ') || '∅'}
                        {'}'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          propsA.isEmpty
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {propsA.isEmpty ? 'Empty (∅)' : 'Non-empty'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 font-semibold">
                        {propsA.isUniversal ? 'Universal (Σ*)' : propsA.isInfinite ? 'Infinite' : 'Finite'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = complementDfa(activeMachine);
                      onOpenMachine(res, `Computed Complement ¬(${activeMachine.name}).`);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    Complement (¬A)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = reverseAutomaton(activeMachine);
                      onOpenMachine(res, `Computed Reversal (${activeMachine.name})ᴿ.`);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    Reverse (Aᴿ)
                  </button>
                  <button
                    type="button"
                    onClick={handleExtractRegex}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
                  >
                    <AppIcon icon={SparklesIcon} size={13} />
                    Extract RegEx (GNFA)
                  </button>
                </div>

                {extractedRegex !== null && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                        Equivalent Regular Expression
                      </div>
                      <div className="font-mono text-xs text-slate-900 dark:text-white break-all mt-0.5">
                        {extractedRegex}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(extractedRegex);
                        onNotify('Copied extracted regular expression.');
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 shrink-0"
                      title="Copy regex"
                    >
                      <AppIcon icon={Copy01Icon} size={15} />
                    </button>
                  </div>
                )}
              </div>

              {/* Machine B Selector & Equivalence Verdict */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-teal-700 text-white font-mono text-[10px] font-bold">
                      B
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Compare Against
                    </span>
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setCompareSource('tab')}
                      disabled={peerMachines.length === 0}
                      className={`px-2.5 py-1 rounded-md transition-colors disabled:opacity-40 ${
                        compareSource === 'tab'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Open Tab ({peerMachines.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareSource('regex')}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        compareSource === 'regex'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Regex Pattern
                    </button>
                  </div>
                </div>

                {compareSource === 'tab' && peerMachines.length > 0 ? (
                  <select
                    value={selectedPeerId || peerMachines[0]?.id}
                    onChange={(e) => setSelectedPeerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  >
                    {peerMachines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.type === 'eNFA' ? 'ε-NFA' : m.type} · {m.states.length} states)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div>
                    <input
                      type="text"
                      value={compareRegex}
                      onChange={(e) => setCompareRegex(e.target.value)}
                      placeholder="e.g. (a+b)*aba(a+b)*"
                      className={`w-full px-3 py-2 rounded-xl border font-mono text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        compareValidation.valid
                          ? 'border-slate-200 dark:border-slate-700 focus:ring-teal-500/40'
                          : 'border-rose-400 focus:ring-rose-500/30'
                      }`}
                    />
                    {!compareValidation.valid && compareRegex.trim() !== '' && (
                      <p className="mt-1 text-[11px] font-mono text-rose-600 dark:text-rose-400">
                        {compareValidation.error}
                      </p>
                    )}
                  </div>
                )}

                {/* Equivalence Result Banner */}
                {equivalence && machineB && (
                  <div
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      equivalence.equivalent
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800'
                        : 'bg-rose-50/70 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AppIcon
                          icon={equivalence.equivalent ? CheckmarkCircle02Icon : CancelCircleIcon}
                          size={18}
                          className={
                            equivalence.equivalent
                              ? 'text-emerald-600 dark:text-emerald-400 mt-0.5'
                              : 'text-rose-600 dark:text-rose-400 mt-0.5'
                          }
                        />
                        <div>
                          <div
                            className={`text-xs font-bold ${
                              equivalence.equivalent
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            {equivalence.equivalent
                              ? 'Languages are Equivalent — L(A) = L(B)'
                              : 'Languages Differ — Counterexample Found'}
                          </div>
                          {equivalence.equivalent ? (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                              Both automata accept the exact same language over Σ = {'{'}
                              {equivalence.alphabet.join(', ')}
                              {'}'}.
                            </p>
                          ) : (
                            <div className="text-[11px] text-rose-800 dark:text-rose-300 mt-1 space-y-1">
                              <div>
                                Shortest counterexample:{' '}
                                <span className="px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-900 font-mono font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                  {equivalence.counterexample === ''
                                    ? 'ε (empty string)'
                                    : equivalence.counterexample}
                                </span>
                              </div>
                              <div className="font-mono text-[10.5px]">
                                A: {equivalence.acceptedByFirst ? 'ACCEPT' : 'REJECT'} · B:{' '}
                                {equivalence.acceptedBySecond ? 'ACCEPT' : 'REJECT'}
                                {equivalence.firstSubsetOfSecond && ' · L(A) ⊂ L(B)'}
                                {equivalence.secondSubsetOfFirst && ' · L(B) ⊂ L(A)'}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {!equivalence.equivalent && equivalence.counterexample !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            onTraceCounterexample(equivalence.counterexample!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-[11px] font-semibold shrink-0 transition-colors"
                        >
                          <AppIcon icon={PlayIcon} size={12} />
                          Trace
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Binary Product Construction Buttons */}
                {machineB && (
                  <div className="pt-1">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Construct Combined Minimized DFA
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { op: 'union', label: 'Union (A ∪ B)' },
                          { op: 'intersection', label: 'Intersect (A ∩ B)' },
                          { op: 'difference', label: 'Diff (A \\ B)' },
                          { op: 'symdiff', label: 'SymDiff (A Δ B)' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.op}
                          type="button"
                          onClick={() => handleBinaryOp(item.op, item.label)}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/40 text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
