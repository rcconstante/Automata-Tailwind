import React, { useEffect, useState } from 'react';
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PreviousIcon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { WalkthroughFrame, WalkthroughSession } from '../../engine/walkthroughEngine';
import { PARTITION_RING_COLORS } from './AutomataCanvas';

interface WalkthroughOverlayProps {
  session: WalkthroughSession;
  frameIndex: number;
  onFrameChange: (nextIdx: number) => void;
  onFinishOpenMachine: () => void;
  onExit: () => void;
}

export const WalkthroughOverlay: React.FC<WalkthroughOverlayProps> = ({
  session,
  frameIndex,
  onFrameChange,
  onFinishOpenMachine,
  onExit,
}) => {
  const [playing, setPlaying] = useState(false);
  const maxIdx = Math.max(0, session.frames.length - 1);
  const safeIdx = Math.min(frameIndex, maxIdx);
  const frame: WalkthroughFrame = session.frames[safeIdx];

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= maxIdx) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      onFrameChange(Math.min(safeIdx + 1, maxIdx));
    }, 1150);
    return () => window.clearTimeout(t);
  }, [playing, safeIdx, maxIdx, onFrameChange]);

  return (
    <>
      {/* TOP-CENTER DARK WALKTHROUGH TRANSPORT BAR */}
      <div
        className="fixed left-1/2 -translate-x-1/2 top-3.5 z-30 max-w-[94vw]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#141722] text-slate-100 border border-teal-500/40 shadow-[0_14px_38px_rgba(15,23,42,0.28)] overflow-x-auto [scrollbar-width:none]">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-300 font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0">
            <AppIcon icon={SparklesIcon} size={12} />
            Walkthrough
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onFrameChange(Math.max(0, safeIdx - 1));
              }}
              disabled={safeIdx <= 0}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 transition-colors"
              aria-label="Previous walkthrough step"
            >
              <AppIcon icon={PreviousIcon} size={15} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (safeIdx >= maxIdx) {
                  onFrameChange(0);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 text-white shadow-sm transition-colors"
              aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}
            >
              <AppIcon icon={playing ? PauseIcon : PlayIcon} size={15} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onFrameChange(Math.min(maxIdx, safeIdx + 1));
              }}
              disabled={safeIdx >= maxIdx}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 transition-colors"
              aria-label="Next walkthrough step"
            >
              <AppIcon icon={NextIcon} size={15} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onFrameChange(0);
              }}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              aria-label="Restart walkthrough"
            >
              <AppIcon icon={RefreshIcon} size={14} />
            </button>
          </div>

          <span className="font-mono text-[11px] text-slate-300 tabular-nums shrink-0 px-1">
            Step {safeIdx + 1}/{session.frames.length}
          </span>

          <div className="h-5 w-px bg-slate-800 shrink-0" />

          <button
            type="button"
            onClick={onFinishOpenMachine}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shrink-0"
          >
            <AppIcon icon={CheckmarkCircle02Icon} size={14} />
            <span>Open Result</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
            title="Exit walkthrough"
            aria-label="Exit walkthrough"
          >
            <AppIcon icon={Cancel01Icon} size={14} />
          </button>
        </div>
      </div>

      {/* FLOATING RIGHT WALKTHROUGH INSPECTOR CARD */}
      <div
        className="fixed right-3.5 top-20 z-30 w-[330px] sm:w-[375px] max-h-[calc(100dvh-180px)] flex flex-col rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_18px_48px_rgba(15,23,42,0.14)] overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {session.title}
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            {frame.title}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
            {frame.explanation}
          </p>
        </div>

        <div className="flex-1 overflow-auto p-3.5 space-y-3">
          {/* Thompson: Highlighted Regex Sub-Expression */}
          {frame.regexHighlight && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Active AST Sub-Expression
              </div>
              <div className="font-mono text-sm tracking-wide break-all text-slate-400 dark:text-slate-500">
                <span>{frame.regexHighlight.regex.slice(0, frame.regexHighlight.start)}</span>
                <span className="px-1 py-0.5 rounded bg-teal-600 text-white font-bold shadow-xs">
                  {frame.regexHighlight.regex.slice(
                    frame.regexHighlight.start,
                    frame.regexHighlight.end
                  )}
                </span>
                <span>{frame.regexHighlight.regex.slice(frame.regexHighlight.end)}</span>
              </div>
            </div>
          )}

          {/* Subset Construction: Live Subset Transition Table */}
          {frame.subsetTable && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                    <th className="py-1.5 px-2 font-semibold">DFA</th>
                    <th className="py-1.5 px-2 font-semibold">NFA Subset</th>
                    {frame.subsetTable.alphabet.map((sym) => (
                      <th
                        key={sym}
                        className={`py-1.5 px-2 font-semibold text-center ${
                          frame.subsetTable?.activeSymbol === sym
                            ? 'text-teal-700 dark:text-teal-300'
                            : ''
                        }`}
                      >
                        {sym}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {frame.subsetTable.rows.map((row) => (
                    <tr
                      key={row.dfaLabel}
                      className={
                        row.isNew
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : row.isCurrent
                          ? 'bg-teal-50/80 dark:bg-teal-950/45 text-teal-900 dark:text-teal-200'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      <td className="py-1.5 px-2 whitespace-nowrap font-bold">
                        {row.isInitial ? '→' : ''}
                        {row.isAccept ? '*' : ''}
                        {row.dfaLabel}
                      </td>
                      <td className="py-1.5 px-2 text-[10.5px]">
                        {'{'}
                        {row.nfaLabels.join(', ')}
                        {'}'}
                      </td>
                      {frame.subsetTable!.alphabet.map((sym) => (
                        <td
                          key={sym}
                          className={`py-1.5 px-2 text-center ${
                            row.isCurrent && frame.subsetTable?.activeSymbol === sym
                              ? 'bg-teal-500/20 text-teal-800 dark:text-teal-200 font-bold rounded'
                              : ''
                          }`}
                        >
                          {row.transitions[sym] ?? '·'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Minimization: Color-Coded Equivalence Partition Groups */}
          {frame.partitions && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Equivalence Partitions ({frame.partitions.groups.length})</span>
                {frame.partitions.splitSymbol && (
                  <span className="font-mono text-teal-700 dark:text-teal-300">
                    split on &lsquo;{frame.partitions.splitSymbol}&rsquo;
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {frame.partitions.groups.map((grp) => {
                  const col =
                    PARTITION_RING_COLORS[grp.groupIndex % PARTITION_RING_COLORS.length];
                  return (
                    <div
                      key={grp.label}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border font-mono text-xs transition-all ${
                        grp.isHighlighted
                          ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-400 dark:border-teal-600 shadow-xs'
                          : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: col }}
                        />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {grp.label}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          = {'{'}
                          {grp.stateLabels.join(', ')}
                          {'}'}
                        </span>
                      </div>
                      {grp.isAccept && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-semibold">
                          ACCEPT
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Step progress strip */}
        <div className="px-4 py-2 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>{session.subtitle}</span>
          <span>{Math.round(((safeIdx + 1) / session.frames.length) * 100)}%</span>
        </div>
      </div>
    </>
  );
};
