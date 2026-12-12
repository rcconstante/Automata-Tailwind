import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AppleIcon,
  ArrowDataTransferHorizontalIcon,
  ArrowRight02Icon,
  CancelCircleIcon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  CodeIcon,
  CrownIcon,
  Download04Icon,
  Layers01Icon,
  Loading03Icon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';
import { AutomataCanvas } from '../components/studio/AutomataCanvas';
import { EXAMPLE_MACHINES } from '../engine/examples';
import { simulateMachine } from '../engine/automataEngine';
import { compileRegexToMachine, validateRegexSyntax } from '../engine/regexEngine';
import { AutomatonMachine } from '../engine/types';
import { useAccount } from '../contexts/AccountContext';

const TYPE_PILL: Record<string, string> = {
  DFA: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
  NFA: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
  eNFA: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  PDA: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
};

const QUICK_PATTERNS = [
  { label: '(a+b)*aba', pattern: '(a+b)*aba' },
  { label: '(0+1)*01', pattern: '(0+1)*01' },
  { label: '(aa+bb)(a+b)*', pattern: '(aa+bb)(a+b)*' },
  {
    label: '25-state Challenge',
    pattern: '(aa+bb)(a+b)*(aba+bab+bbb+aaa)(ab+ba)*(bb+aa)(a+b)*(a*ba*ba*)(bab+bba+bbb+aba)(a+b)*',
  },
];

function computeViewBox(machine: AutomatonMachine): string {
  if (machine.states.length === 0) return '0 0 800 360';
  const xs = machine.states.map((s) => s.x);
  const ys = machine.states.map((s) => s.y);
  const padX = 95;
  const padY = 85;
  const minX = Math.min(...xs) - padX;
  const minY = Math.min(...ys) - padY;
  const w = Math.max(460, Math.max(...xs) + padX - minX);
  const h = Math.max(240, Math.max(...ys) + padY - minY);
  return `${Math.round(minX)} ${Math.round(minY)} ${Math.round(w)} ${Math.round(h)}`;
}

export default function Home() {
  const navigate = useNavigate();
  const { account, openAuthModal } = useAccount();

  // Interactive Centerpiece Workbench state
  const [pattern, setPattern] = useState('(a+b)*aba');
  const [targetType, setTargetType] = useState<'DFA' | 'NFA' | 'eNFA'>('DFA');
  const [workbenchMachine, setWorkbenchMachine] = useState<AutomatonMachine>(() =>
    compileRegexToMachine('(a+b)*aba', 'DFA')
  );
  const [isBuilding, setIsBuilding] = useState(false);
  const [simInput, setSimInput] = useState<string>(() => workbenchMachine.defaultInput);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const syntax = useMemo(() => validateRegexSyntax(pattern), [pattern]);
  const steps = useMemo(
    () => simulateMachine(workbenchMachine, simInput),
    [workbenchMachine, simInput]
  );
  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const activeStep = steps[safeStepIdx] ?? null;

  useEffect(() => {
    if (!playing) return;
    if (safeStepIdx >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, steps.length - 1));
    }, 620);
    return () => clearTimeout(timer);
  }, [playing, safeStepIdx, steps.length]);

  const buildPattern = (nextPattern: string, nextType: 'DFA' | 'NFA' | 'eNFA') => {
    if (!validateRegexSyntax(nextPattern).valid) return;
    setIsBuilding(true);
    setPlaying(false);
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          const built = compileRegexToMachine(nextPattern, nextType);
          setWorkbenchMachine(built);
          setSimInput(built.defaultInput);
          setStepIdx(0);
        } finally {
          setIsBuilding(false);
        }
      }, 45);
    });
  };

  const handleOpenInStudio = () => {
    navigate(
      `/simulator?regex=${encodeURIComponent(pattern)}&type=${encodeURIComponent(targetType)}`
    );
  };

  const viewBox = useMemo(() => computeViewBox(workbenchMachine), [workbenchMachine]);

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17]">
      {/* CENTERED MONUMENT HERO + FULL-WIDTH INTERACTIVE WORKBENCH */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80">
        {/* Subtle radial top glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[760px] h-[360px] rounded-full bg-teal-500/10 dark:bg-teal-400/10 blur-3xl"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-16 sm:pb-24">
          {/* Centered editorial header */}
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs mb-6">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              <span className="font-mono text-[11px] font-semibold tracking-wider uppercase text-slate-600 dark:text-slate-300">
                Statecraft Studio · Web + Apple App Store
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold tracking-[-0.04em] text-slate-900 dark:text-white leading-[1.04] mb-5">
              Design automata at the{' '}
              <span className="text-teal-700 dark:text-teal-400">speed of thought.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl mx-auto mb-8">
              Compile complex regular expressions straight into minimized DFAs, NFAs, or ε-NFAs,
              trace pushdown stacks live, and sketch formal machines on a distraction-free blueprint
              canvas.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/simulator"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Launch Web Studio</span>
                <AppIcon icon={ArrowRight02Icon} size={16} />
              </Link>
              <button
                type="button"
                onClick={() => openAuthModal(account ? 'upgrade' : 'signup')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-400 dark:hover:border-teal-600 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors"
              >
                <AppIcon icon={UserCircleIcon} size={16} />
                <span>{account ? `Account (${account.name})` : 'Create Free Account'}</span>
              </button>
            </div>
          </div>

          {/* FULL-WIDTH INTERACTIVE REGEX-TO-AUTOMATON WORKBENCH STAGE */}
          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E1420] shadow-[0_24px_70px_rgba(15,23,42,0.10)] overflow-hidden">
            {/* Dark Studio Chrome Header */}
            <div className="bg-[#121622] text-slate-100 px-4 sm:px-5 py-3.5 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    buildPattern(pattern, targetType);
                  }}
                  className="flex items-center gap-2 flex-1 min-w-0"
                >
                  <div className="relative flex-1 min-w-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                      REGEX
                    </span>
                    <input
                      type="text"
                      value={pattern}
                      onChange={(e) => setPattern(e.target.value)}
                      placeholder="Enter regular expression..."
                      className={`w-full pl-16 pr-3 py-2 rounded-xl bg-slate-900 border font-mono text-xs text-white focus:outline-none ${
                        syntax.valid
                          ? 'border-slate-700 focus:border-teal-500'
                          : 'border-rose-500'
                      }`}
                    />
                  </div>

                  {/* DFA / NFA / eNFA selector */}
                  <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                    {(['DFA', 'NFA', 'eNFA'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTargetType(t);
                          buildPattern(pattern, t);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors ${
                          targetType === t
                            ? 'bg-teal-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t === 'eNFA' ? 'ε-NFA' : t}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={!syntax.valid || isBuilding}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors shrink-0"
                  >
                    <AppIcon
                      icon={isBuilding ? Loading03Icon : SparklesIcon}
                      size={14}
                      className={isBuilding ? 'animate-spin' : ''}
                    />
                    <span className="hidden sm:inline">{isBuilding ? 'Building…' : 'Render'}</span>
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_PATTERNS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => {
                      setPattern(qp.pattern);
                      buildPattern(qp.pattern, targetType);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition-colors ${
                      pattern === qp.pattern
                        ? 'bg-teal-500/20 border-teal-500/50 text-teal-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Blueprint Graph Area */}
            <div className="relative bg-blueprint-grid h-[340px] sm:h-[390px] w-full">
              {!syntax.valid && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-mono shadow-md">
                  {syntax.error}
                </div>
              )}

              {isBuilding && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/70 dark:bg-slate-950/70 backdrop-blur-xs">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg text-xs font-semibold text-slate-800 dark:text-slate-100">
                    <AppIcon icon={Loading03Icon} size={16} className="text-teal-600 animate-spin" />
                    <span>Compiling &amp; arranging states…</span>
                  </div>
                </div>
              )}

              <AutomataCanvas
                machine={workbenchMachine}
                activeStep={activeStep}
                readonly
                viewBox={viewBox}
                className="w-full h-full"
              />

              {/* Subtle bottom-right metadata pill */}
              <div className="absolute bottom-3 right-4 z-10 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-teal-700 dark:text-teal-400">
                  {workbenchMachine.type === 'eNFA' ? 'ε-NFA' : workbenchMachine.type}
                </span>
                <span>·</span>
                <span>{workbenchMachine.states.length} states</span>
                <span>·</span>
                <span>{workbenchMachine.transitions.length} edges</span>
              </div>
            </div>

            {/* Bottom Interactive Trace Bar */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-[#111622] border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    if (safeStepIdx >= steps.length - 1) {
                      setStepIdx(0);
                      setPlaying(true);
                    } else {
                      setPlaying((p) => !p);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold transition-colors"
                >
                  <AppIcon icon={playing ? PauseIcon : PlayIcon} size={13} />
                  <span>{playing ? 'Pause' : 'Trace'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx((i) => Math.min(i + 1, Math.max(0, steps.length - 1)));
                  }}
                  disabled={safeStepIdx >= steps.length - 1}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                  title="Step forward"
                >
                  <AppIcon icon={NextIcon} size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx(0);
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  title="Reset"
                >
                  <AppIcon icon={RefreshIcon} size={14} />
                </button>

                <div className="flex items-center gap-1.5 ml-1">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Test string:
                  </span>
                  <input
                    type="text"
                    value={simInput}
                    onChange={(e) => {
                      setSimInput(e.target.value.replace(/\s+/g, ''));
                      setStepIdx(0);
                      setPlaying(false);
                    }}
                    className="w-36 sm:w-44 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>

                {activeStep && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold ${
                      activeStep.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : activeStep.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {activeStep.status === 'accepted' && (
                      <AppIcon icon={CheckmarkCircle02Icon} size={13} />
                    )}
                    {activeStep.status === 'rejected' && (
                      <AppIcon icon={CancelCircleIcon} size={13} />
                    )}
                    <span>
                      {activeStep.status === 'accepted'
                        ? 'Accepted'
                        : activeStep.status === 'rejected'
                        ? 'Rejected'
                        : `Step ${safeStepIdx}/${Math.max(0, steps.length - 1)}`}
                    </span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleOpenInStudio}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline ml-auto"
              >
                <span>Open in Full Studio</span>
                <AppIcon icon={ArrowRight02Icon} size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ASYMMETRIC BENTO ARCHITECTURE SHOWCASE */}
      <section className="py-16 lg:py-24 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              Engineered for Formal Languages
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-2">
              Every formal tool in one fast, pure-TypeScript engine.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Wide Bento Card 1 */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-teal-700 dark:text-teal-400 font-mono text-xs font-semibold mb-3">
                  <AppIcon icon={CodeIcon} size={15} />
                  <span>ZERO-WASM COMPILER PIPELINE</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  Handles massive regular expressions in milliseconds
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                  From compact classroom expressions to 25-state and 33-state textbook DFAs, our
                  indexed subset construction and partition-refinement minimizer compile accurately
                  with zero external CDN failures.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {['Regex AST', 'Thompson ε-NFA', 'Direct NFA', 'Subset DFA', 'Hopcroft Min'].map(
                  (stage, idx, arr) => (
                    <React.Fragment key={stage}>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {stage}
                      </span>
                      {idx < arr.length - 1 && (
                        <AppIcon icon={ArrowRight02Icon} size={13} className="text-teal-600" />
                      )}
                    </React.Fragment>
                  )
                )}
              </div>
            </div>

            {/* Dark Bento Card 2 */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#121622] text-white p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-rose-400 font-mono text-xs font-semibold mb-3">
                  <AppIcon icon={Layers01Icon} size={15} />
                  <span>PUSHDOWN AUTOMATA</span>
                </div>
                <h3 className="text-xl font-bold mb-2">Live stack frame tracing</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">
                  Write <code className="font-mono text-teal-300">a, ε → A</code> push/pop
                  transitions and inspect your LIFO stack grow and unwind step by step.
                </p>
              </div>
              <div className="flex items-end gap-2 font-mono text-xs">
                {['$', 'A', 'A', 'A'].map((frame, i) => (
                  <div
                    key={i}
                    className={`flex-1 py-2 text-center rounded-lg border ${
                      i === 3
                        ? 'bg-teal-500/20 border-teal-400 text-teal-300 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {frame}
                  </div>
                ))}
              </div>
            </div>

            {/* Bento Card 3 */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-teal-700 dark:text-teal-400 font-mono text-xs font-semibold mb-3">
                  <AppIcon icon={CheckListIcon} size={15} />
                  <span>BATCH TEST RUNNER</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  Validate dozens of strings at once
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                  Paste an entire grading rubric, inspect instant Accept/Reject verdicts, and click
                  Trace on any edge case to step through it visually.
                </p>
              </div>
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                  <span>aaaaaaabbaba</span>
                  <span className="font-bold">ACCEPT</span>
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
                  <span>ababba</span>
                  <span className="font-bold">REJECT</span>
                </div>
              </div>
            </div>

            {/* Bento Card 4 */}
            <div className="lg:col-span-7 rounded-2xl border border-teal-800/40 bg-gradient-to-br from-teal-900 via-[#0F2A2E] to-[#111622] text-white p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-teal-300 font-mono text-xs font-semibold mb-3">
                  <AppIcon icon={ArrowDataTransferHorizontalIcon} size={15} />
                  <span>SPATIAL WORKBENCH &amp; EXPORTS</span>
                </div>
                <h3 className="text-xl font-bold mb-2">
                  Contextual controls, ⌘K palette, and crisp diagram exports
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  Double-click to add states, Shift-drag curved transitions, convert NFA→DFA or
                  minimize in one click, and export publication-ready 2× PNG, SVG, or JSON files.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                  <AppIcon icon={Download04Icon} size={14} /> 2× PNG &amp; SVG
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                  Shareable URLs
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                  Multi-tab Local Workspace
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CURATED EXAMPLES */}
      <section id="examples" className="py-16 lg:py-24 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
                Canonical Library
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2">
                Start from a verified machine
              </h2>
            </div>
            <Link
              to="/simulator"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline"
            >
              <span>Open blank canvas</span>
              <AppIcon icon={ArrowRight02Icon} size={15} />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {EXAMPLE_MACHINES.map((machine) => (
              <Link
                key={machine.id}
                to={`/simulator?example=${machine.id}`}
                className="group flex flex-col justify-between p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-500 dark:hover:border-teal-500 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border ${TYPE_PILL[machine.type]}`}
                    >
                      {machine.type === 'eNFA' ? 'ε-NFA' : machine.type}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {machine.states.length} states · {machine.transitions.length} edges
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors mb-1.5">
                    {machine.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {machine.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    Tape: <span className="text-slate-800 dark:text-slate-200">{machine.defaultInput}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                    <span>Launch</span>
                    <AppIcon icon={ArrowRight02Icon} size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING & APP STORE UPGRADE SECTION */}
      <section className="py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#111622] text-white border border-slate-800 p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 font-mono text-[11px] font-semibold text-teal-300">
                <AppIcon icon={CrownIcon} size={13} />
                <span>FREE ON WEB · $10 PRO VIA APP STORE</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Start free on the web. Upgrade once on the App Store.
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Create your free Statecraft account in your browser. When you want Pro cloud sync,
                unlimited workspaces, and native iOS/macOS offline tools, download Statecraft on
                the Apple App Store and unlock Pro for a one-time <strong>$10 USD</strong> In-App
                Purchase.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => openAuthModal(account ? 'upgrade' : 'signup')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors"
                >
                  <AppIcon icon={AppleIcon} size={16} />
                  <span>Upgrade via App Store ($10)</span>
                </button>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-semibold transition-colors"
                >
                  <span>Compare Free vs Pro</span>
                  <AppIcon icon={ArrowRight02Icon} size={14} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <div className="text-sm font-bold text-white">Statecraft Pro</div>
                  <div className="text-xs text-slate-400">One-time Apple App Store IAP</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-teal-400">$10</div>
                  <div className="font-mono text-[10px] text-slate-400">USD · LIFETIME</div>
                </div>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300">
                {[
                  'Sync web account & native iOS/macOS app',
                  'Unlimited saved automata workspaces',
                  'High-DPI 4× PNG, SVG & batch suite exports',
                  'No monthly subscription — pay once in App Store',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <AppIcon icon={CheckmarkCircle02Icon} size={15} className="text-teal-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
