import React, { useEffect, useRef, useState } from 'react';
import {
  Alert02Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  NextIcon,
  PauseIcon,
  PencilEdit01Icon,
  PlayIcon,
  PreviousIcon,
  RefreshIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { SimulationStep } from '../../engine/types';
import { BLANK } from '../../engine/turingEngine';
import { PlaybackSpeed } from './TapeBar';

interface TuringTapeBarProps {
  input: string;
  onInputChange: (next: string) => void;
  tapeCount: 1 | 2 | 3;
  onTapeCountChange: (count: 1 | 2 | 3) => void;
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
}

export const TuringTapeBar: React.FC<TuringTapeBarProps> = ({
  input,
  onInputChange,
  tapeCount,
  onTapeCountChange,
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
}) => {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const maxStep = Math.max(0, totalSteps - 1);
  const status = activeStep?.status ?? 'ready';
  const haltedReason = activeStep?.haltedReason;
  const tapes = activeStep?.tapes ?? [];

  const statusMeta = (() => {
    if (status === 'accepted') {
      return {
        label: 'Accepted',
        cls: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
        icon: CheckmarkCircle02Icon,
        iconCls: 'text-emerald-400',
      };
    }
    if (haltedReason === 'cycle') {
      return {
        label: 'Loop Detected',
        cls: 'bg-amber-500/15 text-amber-300 border border-amber-500/35',
        icon: Alert02Icon,
        iconCls: 'text-amber-400',
      };
    }
    if (status === 'halted' || haltedReason === 'step-limit') {
      return {
        label: 'Step Limit',
        cls: 'bg-amber-500/15 text-amber-300 border border-amber-500/35',
        icon: Alert02Icon,
        iconCls: 'text-amber-400',
      };
    }
    if (status === 'rejected') {
      return {
        label: 'Rejected',
        cls: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
        icon: CancelCircleIcon,
        iconCls: 'text-rose-400',
      };
    }
    if (status === 'running') {
      return {
        label: 'Running',
        cls: 'bg-teal-500/15 text-teal-300 border border-teal-500/30',
        icon: null,
        iconCls: '',
      };
    }
    return {
      label: 'Ready',
      cls: 'bg-slate-800/80 text-slate-300 border border-slate-700/60',
      icon: Clock01Icon,
      iconCls: 'text-slate-400',
    };
  })();

  return (
    <div className="flex flex-col items-center gap-1.5 max-w-[94vw]">
      {/* Top Transport & Input Controls Pill */}
      <div className="flex items-center justify-between sm:justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-[#141722] text-slate-100 shadow-[0_12px_36px_rgba(15,23,42,0.22)] border border-slate-800/90 max-w-full overflow-x-auto [scrollbar-width:none]">
        {/* Initial Tape 1 Input Editor */}
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => onInputChange(e.target.value.replace(/\s+/g, ''))}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
            }}
            placeholder="Initial Tape 1..."
            className="w-36 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-teal-500/70 font-mono text-xs text-white focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Edit initial Tape 1 input"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 font-mono text-xs text-slate-100 transition-colors shrink-0"
          >
            <span className="text-[10px] uppercase tracking-wider text-slate-400">In</span>
            <span className="font-semibold text-teal-300 max-w-[88px] truncate">
              {input || BLANK}
            </span>
            <AppIcon icon={PencilEdit01Icon} size={12} className="text-slate-400" />
          </button>
        )}

        {/* 1T / 2T / 3T Switcher */}
        <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-900/90 border border-slate-800 shrink-0">
          {([1, 2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onTapeCountChange(n)}
              className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold transition-colors ${
                tapeCount === n
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title={`${n}-Tape Turing Machine`}
            >
              {n}T
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-slate-800 shrink-0" />

        {/* Transport Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onStepBack}
            disabled={currentStepIndex <= 0}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Step backward (←)"
            aria-label="Step backward"
          >
            <AppIcon icon={PreviousIcon} size={15} />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 text-white shadow-sm transition-colors"
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
          >
            <AppIcon icon={isPlaying ? PauseIcon : PlayIcon} size={15} />
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={currentStepIndex >= maxStep}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Step forward (→)"
            aria-label="Step forward"
          >
            <AppIcon icon={NextIcon} size={15} />
          </button>

          <button
            type="button"
            onClick={onReset}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            title="Reset (R)"
            aria-label="Reset simulation"
          >
            <AppIcon icon={RefreshIcon} size={14} />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            className="h-8 px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 font-mono text-[11px] font-semibold text-teal-300 tabular-nums transition-colors"
            title="Playback speed (0.5× · 1× · 2×)"
          >
            {playbackSpeed}×
          </button>

          <span className="font-mono text-[11px] text-slate-400 tabular-nums px-1 min-w-[40px] text-center">
            {currentStepIndex}/{maxStep}
          </span>
        </div>

        <div className="h-5 w-px bg-slate-800 shrink-0 hidden sm:block" />

        {/* Halting / Run Status Badge */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium shrink-0 ${statusMeta.cls}`}
        >
          {statusMeta.icon ? (
            <AppIcon icon={statusMeta.icon} size={14} className={statusMeta.iconCls} />
          ) : (
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          )}
          <span>{statusMeta.label}</span>
        </div>
      </div>

      {/* Infinite Bidirectional Multi-Tape Head Display */}
      {tapes.length > 0 && (
        <div className="flex flex-col gap-1 px-2.5 py-2 rounded-2xl bg-[#141722]/95 border border-slate-800/90 shadow-[0_10px_28px_rgba(15,23,42,0.20)] max-w-full overflow-x-auto [scrollbar-width:none]">
          {tapes.map((tape, ti) => (
            <div key={ti} className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-semibold text-indigo-300 uppercase w-6 text-right shrink-0">
                T{ti + 1}
              </span>
              <span className="font-mono text-[10px] text-slate-600 select-none">…</span>
              <div className="flex items-center gap-1">
                {tape.cells.map((cell) => {
                  const isHead = cell.index === tape.head;
                  const isBlank = cell.symbol === BLANK;
                  return (
                    <div key={cell.index} className="flex flex-col items-center">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono text-xs font-semibold border transition-all duration-150 ${
                          isHead
                            ? status === 'accepted'
                              ? 'bg-emerald-500 text-white border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.55)] scale-110'
                              : status === 'rejected'
                              ? 'bg-rose-500 text-white border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.5)] scale-110'
                              : 'bg-teal-500 text-white border-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.55)] scale-110'
                            : isBlank
                            ? 'bg-slate-900/60 text-slate-600 border-slate-800/80'
                            : 'bg-slate-800/90 text-slate-100 border-slate-700/80'
                        }`}
                        title={`Tape ${ti + 1} cell [${cell.index}]`}
                      >
                        {cell.symbol}
                      </span>
                    </div>
                  );
                })}
              </div>
              <span className="font-mono text-[10px] text-slate-600 select-none">…</span>
              <span className="hidden sm:inline font-mono text-[10px] text-slate-500 min-w-[34px] text-right tabular-nums">
                @{tape.head}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
