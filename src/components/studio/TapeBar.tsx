import React, { useState, useRef, useEffect } from 'react';
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CodeIcon,
  Loading03Icon,
  NextIcon,
  PauseIcon,
  PencilEdit01Icon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../AppIcon';
import { SimulationStep } from '../../engine/types';
import { validateRegexSyntax } from '../../engine/regexEngine';

export type BarMode = 'tape' | 'regex';
export type RegexTargetType = 'DFA' | 'NFA' | 'eNFA';

interface TapeBarProps {
  mode: BarMode;
  onModeChange: (mode: BarMode) => void;
  // Tape props
  input: string;
  onInputChange: (next: string) => void;
  currentStepIndex: number;
  totalSteps: number;
  activeStep: SimulationStep | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
  // Inline regex props
  regexText: string;
  onRegexTextChange: (next: string) => void;
  regexTarget: RegexTargetType;
  onRegexTargetChange: (target: RegexTargetType) => void;
  onCompileRegex: (pattern: string, target: RegexTargetType) => void;
  isCompiling?: boolean;
}

function looksLikeRegex(text: string): boolean {
  return /[()*+|?]/.test(text) && text.trim().length >= 2;
}

export const TapeBar: React.FC<TapeBarProps> = ({
  mode,
  onModeChange,
  input,
  onInputChange,
  currentStepIndex,
  totalSteps,
  activeStep,
  isPlaying,
  onTogglePlay,
  onStepForward,
  onReset,
  regexText,
  onRegexTextChange,
  regexTarget,
  onRegexTargetChange,
  onCompileRegex,
  isCompiling = false,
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

  const tapeLooksLikeRegex = mode === 'tape' && looksLikeRegex(input) && validateRegexSyntax(input).valid;
  const regexValidation = mode === 'regex' ? validateRegexSyntax(regexText) : { valid: true };

  return (
    <div className="flex flex-col items-center gap-2 max-w-[94vw]">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#141722] text-slate-100 shadow-[0_12px_36px_rgba(15,23,42,0.22)] border border-slate-800/90 max-w-full overflow-x-auto [scrollbar-width:none]">
        {/* Mode Switcher: TAPE | REGEX */}
        <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => onModeChange('tape')}
            className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
              mode === 'tape'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tape
          </button>
          <button
            type="button"
            onClick={() => onModeChange('regex')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
              mode === 'regex'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AppIcon icon={CodeIcon} size={11} />
            Regex
          </button>
        </div>

        <div className="h-5 w-px bg-slate-800 shrink-0" />

        {mode === 'regex' ? (
          /* INLINE REGEX BUILDER MODE */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (regexValidation.valid && !isCompiling) {
                onCompileRegex(regexText, regexTarget);
              }
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={regexText}
              onChange={(e) => onRegexTextChange(e.target.value)}
              placeholder="e.g. (a+b)*aba or (aa+bb)(a+b)*..."
              className={`w-56 sm:w-72 md:w-80 px-2.5 py-1.5 rounded-lg bg-slate-800/90 border font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none ${
                regexValidation.valid
                  ? 'border-slate-700 focus:border-teal-500'
                  : 'border-rose-500/80 focus:border-rose-400'
              }`}
            />

            {/* DFA / NFA / eNFA selector */}
            <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
              {(['DFA', 'NFA', 'eNFA'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onRegexTargetChange(t)}
                  className={`px-2 py-1 rounded-md font-mono text-[10px] font-semibold transition-colors ${
                    regexTarget === t
                      ? 'bg-teal-600/90 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t === 'eNFA' ? 'ε-NFA' : t}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!regexValidation.valid || isCompiling}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-45 text-white text-xs font-semibold transition-colors shrink-0"
            >
              <AppIcon
                icon={isCompiling ? Loading03Icon : SparklesIcon}
                size={13}
                className={isCompiling ? 'animate-spin' : ''}
              />
              <span>{isCompiling ? 'Building…' : 'Generate'}</span>
            </button>
          </form>
        ) : (
          /* INTERACTIVE TAPE RUNNER MODE */
          <>
            {editing ? (
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => onInputChange(e.target.value.replace(/\s+/g, ''))}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setEditing(false);
                    if (looksLikeRegex(input) && validateRegexSyntax(input).valid) {
                      onRegexTextChange(input);
                      onCompileRegex(input, regexTarget);
                    }
                  } else if (e.key === 'Escape') {
                    setEditing(false);
                  }
                }}
                placeholder="Type input string or paste regex..."
                className="w-52 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-teal-500/70 font-mono text-xs text-white focus:outline-none"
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
                  const WINDOW = 10;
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
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono text-xs font-medium border transition-all ${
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

            {/* Playback controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 text-white transition-colors shadow-sm"
                title={isPlaying ? 'Pause (Space)' : 'Play simulation (Space)'}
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
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition-colors"
                title="Step forward (→)"
              >
                <AppIcon icon={NextIcon} size={15} />
              </button>

              <button
                type="button"
                onClick={onReset}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                title="Reset simulation (R)"
              >
                <AppIcon icon={RefreshIcon} size={15} />
              </button>

              <span className="font-mono text-[11px] text-slate-400 tabular-nums px-1.5 min-w-[38px] text-center">
                {currentStepIndex}/{maxStep}
              </span>
            </div>

            <div className="h-5 w-px bg-slate-800 shrink-0 hidden sm:block" />

            {/* Live Status Badge */}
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
                  <span>Accepted</span>
                </>
              ) : status === 'rejected' ? (
                <>
                  <AppIcon icon={CancelCircleIcon} size={14} className="text-rose-400" />
                  <span>Rejected</span>
                </>
              ) : status === 'running' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                  <span>Running</span>
                </>
              ) : (
                <>
                  <AppIcon icon={Clock01Icon} size={14} className="text-slate-400" />
                  <span>
                    Ready <span className="text-slate-500">{chars.length} symbols</span>
                  </span>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Smart Regex Auto-Detect Banner when user pastes a regex into Tape Input */}
      {tapeLooksLikeRegex && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 text-slate-200 border border-teal-500/40 shadow-lg text-xs">
          <span className="inline-flex items-center gap-1.5 text-teal-300 font-medium">
            <AppIcon icon={SparklesIcon} size={13} />
            Regular expression detected — render as:
          </span>
          {(['DFA', 'NFA', 'eNFA'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => {
                onRegexTextChange(input);
                onRegexTargetChange(kind);
                onCompileRegex(input, kind);
              }}
              className="px-2 py-0.5 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-mono text-[11px] font-semibold transition-colors"
            >
              {kind === 'eNFA' ? 'ε-NFA' : kind}
            </button>
          ))}
        </div>
      )}

      {/* Inline Regex syntax error pill */}
      {mode === 'regex' && !regexValidation.valid && regexText.trim() !== '' && (
        <div className="px-3 py-1 rounded-xl bg-rose-950/95 text-rose-200 border border-rose-500/40 shadow-lg text-[11px] font-mono">
          {regexValidation.error}
        </div>
      )}
    </div>
  );
};
