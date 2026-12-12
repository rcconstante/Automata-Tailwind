import React, { useState, useRef, useEffect } from 'react';
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  NextIcon,
  PauseIcon,
  PencilEdit01Icon,
  PlayIcon,
  PreviousIcon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { MachineType, SimulationStep } from '../../engine/types';
import { validateRegexSyntax } from '../../engine/regexEngine';

export type RegexTargetType = 'DFA' | 'NFA' | 'eNFA';
export type PlaybackSpeed = 0.5 | 1 | 2;

interface TapeBarProps {
  machineType?: MachineType;
  input: string;
  onInputChange: (next: string) => void;
  currentStepIndex: number;
  totalSteps: number;
  activeStep: SimulationStep | null;
  isPlaying: boolean;
  playbackSpeed: PlaybackSpeed;
  onCycleSpeed: () => void;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onQuickCompileRegex?: (pattern: string, target: RegexTargetType) => void;
}

function looksLikeRegex(text: string): boolean {
  return /[()*+|?]/.test(text) && text.trim().length >= 2;
}

export const TapeBar: React.FC<TapeBarProps> = ({
  machineType,
  input,
  onInputChange,
  currentStepIndex,
  totalSteps,
  activeStep,
  isPlaying,
  playbackSpeed,
  onCycleSpeed,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  onQuickCompileRegex,
}) => {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const chars = input.split('');
  const maxStep = Math.max(0, totalSteps - 1);
  const status = activeStep?.status ?? 'ready';
  const isTransducer = machineType === 'Mealy' || machineType === 'Moore';
  const outputChars = (activeStep?.outputSoFar ?? '').split('');
  const tapeLooksLikeRegex =
    !isTransducer && !!onQuickCompileRegex && looksLikeRegex(input) && validateRegexSyntax(input).valid;

  return (
    <div className="flex flex-col items-center gap-2 max-w-[94vw]">
      <div className="flex items-center justify-between sm:justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-[#141722] text-slate-100 shadow-[0_12px_36px_rgba(15,23,42,0.22)] border border-slate-800/90 max-w-full overflow-x-auto [scrollbar-width:none]">
        <span className="hidden sm:inline font-mono text-[10px] font-semibold tracking-widest text-slate-400 uppercase select-none shrink-0 pl-0.5">
          Input
        </span>

        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => onInputChange(e.target.value.replace(/\s+/g, ''))}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                setEditing(false);
              }
            }}
            placeholder="Type input symbols..."
            className="w-44 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-teal-500/70 font-mono text-xs text-white focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Click to edit input string"
            className="group flex items-center gap-1 px-1.5 py-0.5 rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            {chars.length === 0 ? (
              <span className="px-2.5 py-1 rounded-md border border-dashed border-slate-700 font-mono text-xs text-slate-400">
                ε (empty)
              </span>
            ) : (() => {
              const WINDOW = typeof window !== 'undefined' && window.innerWidth < 640 ? 4 : 7;
              const headIdx = Math.max(0, currentStepIndex - 1);
              const start =
                chars.length <= WINDOW
                  ? 0
                  : Math.min(Math.max(0, headIdx - Math.floor(WINDOW / 2)), chars.length - WINDOW);
              const end = Math.min(chars.length, start + WINDOW);
              const visible = chars.slice(start, end);
              return (
                <>
                  {start > 0 && (
                    <span className="font-mono text-[10px] text-slate-500 px-0.5">…</span>
                  )}
                  {visible.map((ch, offset) => {
                    const idx = start + offset;
                    const isHead = currentStepIndex > 0 && idx === currentStepIndex - 1;
                    const isConsumed = idx < currentStepIndex - 1;
                    const isRejectedHead = isHead && status === 'rejected';
                    const isAcceptedHead = isHead && status === 'accepted';

                    return (
                      <span
                        key={`${idx}-${ch}`}
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono text-xs font-medium border transition-all duration-200 ${
                          isRejectedHead
                            ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.5)] scale-105'
                            : isAcceptedHead
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] scale-105'
                            : isHead
                            ? 'bg-teal-500 text-white border-teal-400 shadow-[0_0_12px_rgba(20,184,166,0.5)] scale-105'
                            : isConsumed
                            ? 'bg-slate-800/40 text-slate-500 border-slate-800'
                            : 'bg-slate-800/90 text-slate-100 border-slate-700/80'
                        }`}
                      >
                        {ch}
                      </span>
                    );
                  })}
                  {end < chars.length && (
                    <span className="font-mono text-[10px] text-slate-400 px-0.5">
                      +{chars.length - end}
                    </span>
                  )}
                </>
              );
            })()}
            <AppIcon
              icon={PencilEdit01Icon}
              size={13}
              className="text-slate-500 group-hover:text-teal-400 ml-1 transition-colors"
            />
          </button>
        )}

        <div className="h-5 w-px bg-slate-800 shrink-0" />

        {/* Transport Controls: Step Back · Play/Pause · Step Forward · Reset · Speed */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onStepBack}
            disabled={currentStepIndex <= 0}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 transition-colors"
            title="Step backward (←)"
            aria-label="Step backward"
          >
            <AppIcon icon={PreviousIcon} size={14} />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 text-white transition-colors shadow-sm"
            title={isPlaying ? 'Pause simulation (Space)' : 'Play animation (Space)'}
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
          >
            {isPlaying ? (
              <AppIcon icon={PauseIcon} size={15} />
            ) : (
              <AppIcon icon={PlayIcon} size={15} className="ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={currentStepIndex >= maxStep}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 transition-colors"
            title="Step forward (→)"
            aria-label="Step forward"
          >
            <AppIcon icon={NextIcon} size={14} />
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Reset simulation (R)"
            aria-label="Reset simulation"
          >
            <AppIcon icon={RefreshIcon} size={14} />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            className="h-8 px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 font-mono text-[11px] font-semibold text-teal-300 tabular-nums transition-colors"
            title="Animation playback speed (0.5× · 1× · 2×)"
          >
            {playbackSpeed}×
          </button>

          <span className="font-mono text-[11px] text-slate-400 tabular-nums px-1 min-w-[36px] text-center">
            {currentStepIndex}/{maxStep}
          </span>
        </div>

        <div className="h-5 w-px bg-slate-800 shrink-0 hidden sm:block" />

        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium shrink-0 ${
            status === 'accepted'
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : status === 'rejected'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : status === 'running'
              ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
              : 'bg-slate-800/80 text-slate-300 border border-slate-700/60'
          }`}
        >
          {status === 'accepted' ? (
            <>
              <AppIcon icon={CheckmarkCircle02Icon} size={14} className="text-emerald-400" />
              <span>{isTransducer ? 'Done' : 'Accepted'}</span>
            </>
          ) : status === 'rejected' ? (
            <>
              <AppIcon icon={CancelCircleIcon} size={14} className="text-rose-400" />
              <span>{isTransducer ? 'Halted' : 'Rejected'}</span>
            </>
          ) : status === 'running' ? (
            <>
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span>Running</span>
            </>
          ) : (
            <>
              <AppIcon icon={Clock01Icon} size={14} className="text-slate-400" />
              <span>Ready</span>
            </>
          )}
        </div>
      </div>

      {/* Live Transducer Output Tape Ribbon (Mealy & Moore) */}
      {isTransducer && (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141722]/95 text-slate-100 border border-slate-800/90 shadow-[0_8px_24px_rgba(15,23,42,0.18)] max-w-full overflow-x-auto [scrollbar-width:none]">
          <span className="font-mono text-[10px] font-semibold tracking-widest text-teal-400 uppercase select-none shrink-0">
            Output
          </span>
          <div className="flex items-center gap-1">
            {outputChars.length === 0 ? (
              <span className="font-mono text-[11px] text-slate-500 px-1.5">ε</span>
            ) : (
              outputChars.slice(-14).map((ch, idx, arr) => {
                const isLatest =
                  idx === arr.length - 1 &&
                  Boolean(activeStep?.outputProduced) &&
                  (currentStepIndex > 0 || machineType === 'Moore');
                return (
                  <span
                    key={`${idx}-${ch}-${outputChars.length}`}
                    className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-md font-mono text-[11px] font-semibold border transition-all ${
                      isLatest
                        ? 'bg-teal-500/25 text-teal-200 border-teal-400/70 shadow-[0_0_10px_rgba(20,184,166,0.35)] scale-105'
                        : 'bg-slate-800/80 text-slate-200 border-slate-700/80'
                    }`}
                  >
                    {ch}
                  </span>
                );
              })
            )}
          </div>
          {outputChars.length > 0 && (
            <span className="font-mono text-[10px] text-slate-400 pl-1 border-l border-slate-800 shrink-0">
              len {outputChars.length}
            </span>
          )}
        </div>
      )}

      {tapeLooksLikeRegex && onQuickCompileRegex && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 text-slate-200 border border-teal-500/40 shadow-lg text-xs">
          <span className="inline-flex items-center gap-1.5 text-teal-300 font-medium">
            <AppIcon icon={SparklesIcon} size={13} />
            Regex detected — build as:
          </span>
          {(['DFA', 'NFA', 'eNFA'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => onQuickCompileRegex(input, kind)}
              className="px-2 py-0.5 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-mono text-[11px] font-semibold transition-colors"
            >
              {kind === 'eNFA' ? 'ε-NFA' : kind}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
