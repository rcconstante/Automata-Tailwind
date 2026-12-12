import React, { useMemo } from 'react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { AutomatonMachine, SimulationStep } from '../../engine/types';
import { EPSILON, formatTransitionLabel } from '../../engine/automataEngine';
import { AppIcon } from '../AppIcon';

interface TransitionTableDrawerProps {
  open: boolean;
  onClose: () => void;
  machine: AutomatonMachine;
  activeStep: SimulationStep | null;
}

export const TransitionTableDrawer: React.FC<TransitionTableDrawerProps> = ({
  open,
  onClose,
  machine,
  activeStep,
}) => {
  const { alphabet, outputAlphabet, stateById, initialState, acceptStates } = useMemo(() => {
    const symSet = new Set<string>();
    const outSet = new Set<string>();
    for (const t of machine.transitions) {
      for (const s of t.symbols) {
        symSet.add(s);
      }
      if (machine.type === 'Mealy' && t.output && t.output.trim() !== '') {
        outSet.add(t.output.trim());
      }
    }
    if (machine.type === 'Moore') {
      for (const st of machine.states) {
        if (st.output && st.output.trim() !== '') outSet.add(st.output.trim());
      }
    }
    const sortedAlphabet = Array.from(symSet).sort((a, b) => {
      if (a === EPSILON) return 1;
      if (b === EPSILON) return -1;
      return a.localeCompare(b);
    });
    const map = new Map(machine.states.map((s) => [s.id, s]));
    const init = machine.states.find((s) => s.isInitial) ?? null;
    const accepts = machine.states.filter((s) => s.isAccept);
    return {
      alphabet: sortedAlphabet,
      outputAlphabet: Array.from(outSet).sort(),
      stateById: map,
      initialState: init,
      acceptStates: accepts,
    };
  }, [machine]);

  if (!open) return null;

  const activeIds = new Set(activeStep?.activeStateIds ?? []);
  const activeTransitionIds = new Set(activeStep?.activeTransitionIds ?? []);

  return (
    <div
      className="fixed right-3.5 top-16 z-30 w-[330px] sm:w-[380px] max-h-[calc(100dvh-160px)] flex flex-col rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_18px_48px_rgba(15,23,42,0.14)] overflow-hidden"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800">
              δ
            </span>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
              Formal Definition &amp; Transition Table
            </h3>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
            {machine.type === 'Mealy' || machine.type === 'Moore'
              ? `M = (Q, Σ, Δ, δ, λ, ${initialState?.label ?? 'q0'})`
              : machine.type === 'TM'
              ? `M = (Q, Σ, Γ, δ, ${initialState?.label ?? 'q0'}, ${machine.blankSymbol ?? '␣'}, F) · ${machine.tapeCount ?? 1}T`
              : `M = (Q, Σ, δ, ${initialState?.label ?? 'q0'}, F)`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Close transition table"
        >
          <AppIcon icon={Cancel01Icon} size={14} />
        </button>
      </div>

      {/* Formal Tuple Summary */}
      <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
        <div className="truncate">
          <span className="text-slate-400">Q = </span>
          {'{'}
          {machine.states.map((s) => s.label).join(', ') || '∅'}
          {'}'}
        </div>
        <div className="truncate">
          <span className="text-slate-400">Σ = </span>
          {'{'}
          {alphabet.filter((s) => s !== EPSILON).join(', ') || '∅'}
          {'}'}
        </div>
        {machine.type === 'Mealy' || machine.type === 'Moore' ? (
          <div className="truncate">
            <span className="text-slate-400">Δ = </span>
            {'{'}
            {outputAlphabet.join(', ') || '∅'}
            {'}'}
          </div>
        ) : (
          <div className="truncate">
            <span className="text-slate-400">F = </span>
            {'{'}
            {acceptStates.map((s) => s.label).join(', ') || '∅'}
            {'}'}
          </div>
        )}
      </div>

      {/* Matrix / Rules Body */}
      <div className="flex-1 overflow-auto p-3">
        {machine.type === 'PDA' || machine.type === 'TM' ? (
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                <th className="py-1.5 px-2 font-semibold">From</th>
                <th className="py-1.5 px-2 font-semibold">
                  {machine.type === 'TM' ? 'Read → Write, Move' : 'Read, Pop → Push'}
                </th>
                <th className="py-1.5 px-2 font-semibold">To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {machine.transitions.map((t) => {
                const isFired = activeTransitionIds.has(t.id);
                const from = stateById.get(t.from);
                const to = stateById.get(t.to);
                return (
                  <tr
                    key={t.id}
                    className={
                      isFired
                        ? 'bg-teal-50/90 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    <td className="py-1.5 px-2">{from?.label ?? t.from}</td>
                    <td className="py-1.5 px-2">
                      {machine.type === 'TM'
                        ? formatTransitionLabel(t, 'TM')
                        : `${t.symbols.join(', ')}, ${t.pop || EPSILON} → ${t.push || EPSILON}`}
                    </td>
                    <td className="py-1.5 px-2">{to?.label ?? t.to}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : alphabet.length === 0 || machine.states.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Add states and transitions to inspect δ(q, a).
          </div>
        ) : (
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                <th className="py-1.5 px-2 font-semibold sticky left-0 bg-white dark:bg-slate-900">
                  State
                </th>
                {machine.type === 'Moore' && (
                  <th className="py-1.5 px-2 font-semibold text-center text-teal-600 dark:text-teal-400">
                    λ(q)
                  </th>
                )}
                {alphabet.map((sym) => (
                  <th key={sym} className="py-1.5 px-2 font-semibold text-center">
                    {sym}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {machine.states.map((st) => {
                const isCurrent = activeIds.has(st.id);
                return (
                  <tr
                    key={st.id}
                    className={
                      isCurrent
                        ? 'bg-teal-50/80 dark:bg-teal-950/45 text-teal-800 dark:text-teal-200'
                        : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    <td className="py-1.5 px-2 font-semibold whitespace-nowrap sticky left-0 bg-inherit">
                      {st.isInitial ? '→ ' : ''}
                      {st.isAccept ? '*' : ''}
                      {st.label}
                    </td>
                    {machine.type === 'Moore' && (
                      <td className="py-1.5 px-2 text-center font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap">
                        {st.output || EPSILON}
                      </td>
                    )}
                    {alphabet.map((sym) => {
                      const matchingEdges = machine.transitions.filter(
                        (t) => t.from === st.id && t.symbols.includes(sym)
                      );
                      const cellActive = matchingEdges.some((e) => activeTransitionIds.has(e.id));
                      const displayVal = (() => {
                        if (matchingEdges.length === 0) return '∅';
                        if (machine.type === 'Mealy') {
                          const e = matchingEdges[0];
                          const targetLabel = stateById.get(e.to)?.label ?? e.to;
                          return `${targetLabel} / ${e.output || EPSILON}`;
                        }
                        const targets = matchingEdges
                          .map((t) => stateById.get(t.to)?.label ?? t.to)
                          .filter((v, i, arr) => arr.indexOf(v) === i);
                        return machine.type === 'DFA' || machine.type === 'Moore'
                          ? targets[0]
                          : `{${targets.join(',')}}`;
                      })();
                      return (
                        <td
                          key={sym}
                          className={`py-1.5 px-2 text-center whitespace-nowrap ${
                            cellActive
                              ? 'bg-teal-500/20 text-teal-800 dark:text-teal-200 font-bold rounded'
                              : matchingEdges.length === 0
                              ? 'text-slate-300 dark:text-slate-600'
                              : ''
                          }`}
                        >
                          {displayVal}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
