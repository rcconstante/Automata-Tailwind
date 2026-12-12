import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDataTransferHorizontalIcon,
  ArrowRight02Icon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  CodeIcon,
  Download04Icon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';
import { AutomataCanvas } from '../components/studio/AutomataCanvas';
import { EXAMPLE_MACHINES, HERO_DEMO_MACHINE } from '../engine/examples';
import { simulateMachine } from '../engine/automataEngine';
import { compileRegexToMachine, validateRegexSyntax } from '../engine/regexEngine';

const TYPE_PILL: Record<string, string> = {
  DFA: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
  NFA: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
  eNFA: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  PDA: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
};

const CORE_PILLARS = [
  {
    code: '01 · TRACE',
    icon: PlayIcon,
    title: 'Step symbol by symbol',
    body: 'Watch active states, fired edges, parallel NFA branches, and live PDA stack frames animate in lockstep with the tape head.',
  },
  {
    code: '02 · COMPILE',
    icon: CodeIcon,
    title: 'Regex to minimized DFA',
    body: 'Type any regular expression like (a+b)*aba and compile straight to Thompson ε-NFA, NFA, or partition-minimized DFA.',
  },
  {
    code: '03 · CONVERT',
    icon: ArrowDataTransferHorizontalIcon,
    title: 'Formal transformations',
    body: 'Eliminate ε-transitions, run subset construction, minimize equivalent states, and auto-arrange graphs in a single click.',
  },
  {
    code: '04 · EXPORT',
    icon: Download04Icon,
    title: 'Local-first & portable',
    body: 'Everything persists privately in your browser. Run batch test suites, copy shareable links, or export 2× PNG, SVG, and JSON.',
  },
];

export default function Home() {
  const navigate = useNavigate();

  // Hero interactive mini-simulator state
  const [heroInput, setHeroInput] = useState(HERO_DEMO_MACHINE.defaultInput);
  const [heroStepIdx, setHeroStepIdx] = useState(1);
  const [heroPlaying, setHeroPlaying] = useState(false);

  // Quick Regex try-it box
  const [quickRegex, setQuickRegex] = useState('(a+b)*aba');

  const heroSteps = useMemo(
    () => simulateMachine(HERO_DEMO_MACHINE, heroInput),
    [heroInput]
  );

  const safeHeroIdx = Math.min(heroStepIdx, Math.max(0, heroSteps.length - 1));
  const activeHeroStep = heroSteps[safeHeroIdx] ?? null;

  useEffect(() => {
    if (!heroPlaying) return;
    if (safeHeroIdx >= heroSteps.length - 1) {
      setHeroPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setHeroStepIdx((prev) => Math.min(prev + 1, heroSteps.length - 1));
    }, 750);
    return () => clearTimeout(timer);
  }, [heroPlaying, safeHeroIdx, heroSteps.length]);

  const quickValidation = useMemo(() => validateRegexSyntax(quickRegex), [quickRegex]);
  const quickPreview = useMemo(() => {
    if (!quickValidation.valid) return null;
    try {
      return compileRegexToMachine(quickRegex, 'DFA');
    } catch {
      return null;
    }
  }, [quickRegex, quickValidation.valid]);

  const toggleBit = (idx: number) => {
    const arr = heroInput.split('');
    arr[idx] = arr[idx] === '1' ? '0' : '1';
    setHeroInput(arr.join(''));
    setHeroStepIdx(0);
    setHeroPlaying(false);
  };

  const handleOpenQuickRegex = () => {
    if (!quickPreview) return;
    try {
      const encoded = btoa(encodeURIComponent(JSON.stringify(quickPreview)));
      navigate(`/simulator?m=${encoded}`);
    } catch {
      navigate('/simulator');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17]">
      {/* HERO SECTION */}
      <section className="border-b border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 px-6 sm:px-10 lg:px-12 py-16 lg:py-24 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs mb-7">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-slate-600 dark:text-slate-300">
                DFA · NFA · ε-NFA · PDA · Regex Engine
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-[-0.035em] text-slate-900 dark:text-white leading-[1.06] mb-6">
              Craft formal machines.
              <br />
              <span className="text-teal-700 dark:text-teal-400">Trace every state.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mb-8">
              An interactive blueprint studio for automata theory. Draw states and curved
              transitions directly on canvas, compile regular expressions to minimized DFAs,
              and step through inputs one symbol at a time.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-12">
              <Link
                to="/simulator"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Start building</span>
                <AppIcon icon={ArrowRight02Icon} size={16} />
              </Link>
              <a
                href="#examples"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors"
              >
                <span>Browse examples</span>
              </a>
            </div>

            {/* Clean factual workbench specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-7 border-t border-slate-200/80 dark:border-slate-800/80">
              <div>
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">4</div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  Machine models
                </div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">Regex</div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  Live compiler
                </div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">100%</div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  Client-side
                </div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">Free</div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  No sign-up
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Interactive Blueprint Sandbox */}
          <div className="lg:col-span-6 relative border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-slate-800/80 bg-blueprint-grid min-h-[430px] lg:min-h-[560px] flex flex-col justify-between p-5 sm:p-7">
            {/* Subtle top bar inside hero preview */}
            <div className="flex items-center justify-between gap-2 z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 shadow-xs text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {HERO_DEMO_MACHINE.name}
                </span>
                <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  DFA
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white/80 dark:bg-slate-900/80 px-2.5 py-1 rounded-md border border-slate-200/70 dark:border-slate-800">
                Click any bit below to toggle
              </span>
            </div>

            {/* Live SVG Automaton */}
            <div className="flex-1 flex items-center justify-center my-2">
              <AutomataCanvas
                machine={HERO_DEMO_MACHINE}
                activeStep={activeHeroStep}
                readonly
                viewBox="40 35 450 300"
                className="w-full h-[300px] sm:h-[340px]"
              />
            </div>

            {/* Live Interactive Dark Tape Control Bar */}
            <div className="z-10 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#141722] text-white border border-slate-800 shadow-xl">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (safeHeroIdx >= heroSteps.length - 1) {
                      setHeroStepIdx(0);
                      setHeroPlaying(true);
                    } else {
                      setHeroPlaying((p) => !p);
                    }
                  }}
                  className="w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-500 flex items-center justify-center transition-colors"
                  title={heroPlaying ? 'Pause' : 'Play'}
                >
                  <AppIcon icon={heroPlaying ? PauseIcon : PlayIcon} size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroPlaying(false);
                    setHeroStepIdx((i) => Math.min(i + 1, heroSteps.length - 1));
                  }}
                  disabled={safeHeroIdx >= heroSteps.length - 1}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 flex items-center justify-center transition-colors"
                  title="Step forward"
                >
                  <AppIcon icon={NextIcon} size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroPlaying(false);
                    setHeroStepIdx(0);
                  }}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
                  title="Reset"
                >
                  <AppIcon icon={RefreshIcon} size={14} />
                </button>

                <div className="flex items-center gap-1 ml-1">
                  {heroInput.split('').map((bit, idx) => {
                    const isHead = safeHeroIdx > 0 && idx === safeHeroIdx - 1;
                    const status = activeHeroStep?.status;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleBit(idx)}
                        title="Click to flip bit"
                        className={`w-7 h-7 rounded-md font-mono text-xs font-medium border transition-all ${
                          isHead && status === 'accepted'
                            ? 'bg-emerald-500 border-emerald-400 text-white scale-105'
                            : isHead && status === 'rejected'
                            ? 'bg-rose-500 border-rose-400 text-white scale-105'
                            : isHead
                            ? 'bg-teal-500 border-teal-400 text-white scale-105'
                            : 'bg-slate-800/90 border-slate-700 text-slate-200 hover:border-teal-500/70'
                        }`}
                      >
                        {bit}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <span
                  className={`font-mono text-[11px] font-medium ${
                    activeHeroStep?.status === 'accepted'
                      ? 'text-emerald-400'
                      : activeHeroStep?.status === 'rejected'
                      ? 'text-rose-400'
                      : 'text-slate-400'
                  }`}
                >
                  {activeHeroStep?.status === 'accepted'
                    ? 'Accepted'
                    : activeHeroStep?.status === 'rejected'
                    ? 'Rejected'
                    : `Step ${safeHeroIdx}/${Math.max(0, heroSteps.length - 1)}`}
                </span>
                <Link
                  to="/simulator?demo=hero"
                  className="text-xs font-semibold text-teal-400 hover:text-teal-300 inline-flex items-center gap-1"
                >
                  <span>Open in Studio</span>
                  <AppIcon icon={ArrowRight02Icon} size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-COLUMN ARCHITECTURAL FEATURE STRIP */}
      <section className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D121C]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800/80">
          {CORE_PILLARS.map((item) => (
            <div key={item.code} className="p-7 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-[11px] font-semibold tracking-widest text-teal-700 dark:text-teal-400">
                    {item.code}
                  </span>
                  <AppIcon icon={item.icon} size={17} className="text-slate-400 dark:text-slate-500" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE REGEX COMPILER PREVIEW BAND */}
      <section className="py-16 lg:py-20 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 sm:p-9 shadow-xs grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
                <AppIcon icon={SparklesIcon} size={14} />
                <span>Instant Regex Compiler</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Type a regular expression. Get a minimal DFA immediately.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Supports formal union (<code className="font-mono">+</code> or <code className="font-mono">|</code>),
                Kleene star (<code className="font-mono">*</code>), optional (<code className="font-mono">?</code>),
                grouping, and empty string (<code className="font-mono">ε</code> / <code className="font-mono">$</code>).
                Inspect every generated state on the interactive canvas.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {['(a+b)*aba', '(0+1)*01', '(aa+bb)(a+b)*', 'a?b*a'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuickRegex(preset)}
                    className={`px-3 py-1 rounded-lg font-mono text-xs border transition-colors ${
                      quickRegex === preset
                        ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Try an expression
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickRegex}
                  onChange={(e) => setQuickRegex(e.target.value)}
                  placeholder="(a+b)*aba"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
                <button
                  type="button"
                  onClick={handleOpenQuickRegex}
                  disabled={!quickPreview}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <span>Compile</span>
                  <AppIcon icon={ArrowRight02Icon} size={15} />
                </button>
              </div>

              {quickPreview ? (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-medium">
                    <AppIcon icon={CheckmarkCircle02Icon} size={15} />
                    Valid expression
                  </span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    {quickPreview.states.length} min-DFA states · {quickPreview.transitions.length} edges
                  </span>
                </div>
              ) : (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {quickValidation.error}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CURATED WORKED EXAMPLES */}
      <section id="examples" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
                Worked Examples
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2">
                Six canonical machines, one click away.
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

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EXAMPLE_MACHINES.map((machine) => (
              <Link
                key={machine.id}
                to={`/simulator?example=${machine.id}`}
                className="group flex flex-col justify-between p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-400 dark:hover:border-teal-600 hover:shadow-md transition-all"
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

                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors mb-2">
                    {machine.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {machine.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    Input: <span className="text-slate-800 dark:text-slate-200">{machine.defaultInput}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 group-hover:translate-x-0.5 transition-transform">
                    <span>Inspect</span>
                    <AppIcon icon={ArrowRight02Icon} size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM CALLOUT */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#111520] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 border border-slate-800">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-teal-400 font-mono text-xs uppercase tracking-widest mb-3">
                <AppIcon icon={CheckListIcon} size={15} />
                <span>Ready for class, labs & self-study</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                Design, verify, and export your next automaton in seconds.
              </h2>
              <p className="text-sm sm:text-base text-slate-400">
                No installation, no paywall, and your machines stay right in your browser.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/simulator"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition-colors"
              >
                <span>Launch Studio</span>
                <AppIcon icon={ArrowRight02Icon} size={16} />
              </Link>
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 font-semibold text-sm transition-colors"
              >
                <span>Read Study Modules</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
