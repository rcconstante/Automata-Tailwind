import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDataTransferHorizontalIcon,
  CheckmarkCircle02Icon,
  CodeIcon,
  Layers01Icon,
  PlayIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '@/components/AppIcon';
import { StoreBadges } from '@/components/StoreBadges';
import { ProductPacks } from '@/components/ui/product-packs';
import { useAccount } from '@/contexts/AccountContext';

export default function Home() {
  const { account, openAuthModal } = useAccount();

  return (
    <div className="bg-white text-slate-950">
      {/* CALM EDITORIAL HERO */}
      <section className="sc-landing-hero pt-14 sm:pt-24 pb-16 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white/90 text-xs sm:text-sm font-medium text-slate-700 mb-6 sm:mb-8">
            <span className="w-2 h-2 rounded-full bg-teal-600" />
            DFA · NFA · ε-NFA · PDA
          </p>

          <h1 className="mx-auto text-[clamp(2.5rem,1.4rem+4.2vw,5rem)] font-bold leading-[1.03] tracking-[-0.055em] text-slate-950">
            <span className="block">Build automata.</span>
            <span className="block text-teal-700">Watch them run.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
            Draw states and curved transitions, compile regular expressions, and trace inputs symbol by symbol.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/simulator"
              className="px-7 py-3.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold transition-colors"
            >
              Open Studio
            </Link>
            <button
              type="button"
              onClick={() => openAuthModal(account ? 'upgrade' : 'signup')}
              className="px-7 py-3.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-sm sm:text-base font-semibold transition-colors"
            >
              {account ? 'Your Account' : 'Sign up'}
            </button>
          </div>

          <StoreBadges variant="landing" className="mt-6" />
        </div>

        {/* Clean Static Simulator Screenshot Showcase */}
        <div className="max-w-6xl mx-auto mt-12 sm:mt-16">
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-slate-50 p-1.5 sm:p-2 shadow-[0_24px_70px_rgba(15,23,42,0.09)]">
            <img
              src="/studio-preview.png"
              width={1440}
              height={860}
              fetchPriority="high"
              decoding="async"
              alt="Statecraft automata studio showing a 25-state minimized DFA compiled from a regular expression"
              className="w-full h-auto rounded-xl sm:rounded-2xl block border border-slate-200/60"
            />
          </div>
        </div>
      </section>

      {/* FEATURES SHOWCASE */}
      <section
        id="features"
        className="py-16 sm:py-24 px-4 sm:px-6 border-t border-slate-200/70 bg-[#F8FAFC]"
      >
        <div className="max-w-6xl mx-auto">
          <header className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
              Features
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-bold leading-[1.06] tracking-[-0.045em] text-slate-950">
              One workspace from regex to proof
            </h2>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Card 1: Visual Canvas */}
            <article className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-5 flex items-center justify-center min-h-[150px]">
                <svg viewBox="0 0 320 96" className="w-full max-w-[290px] h-auto" aria-hidden="true">
                  <defs>
                    <marker id="f-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" className="fill-slate-400" />
                    </marker>
                    <marker id="f-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#0f766e" />
                    </marker>
                  </defs>
                  <line x1="16" y1="48" x2="46" y2="48" stroke="#0f766e" strokeWidth="1.6" markerEnd="url(#f-arr-t)" />
                  <path d="M 94 38 Q 160 10 224 38" fill="none" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#f-arr-t)" />
                  <path d="M 224 58 Q 160 86 94 58" fill="none" className="stroke-slate-400" strokeWidth="1.5" markerEnd="url(#f-arr)" />
                  <text x="160" y="18" textAnchor="middle" className="font-mono text-[11px] font-semibold fill-teal-700">a</text>
                  <text x="160" y="84" textAnchor="middle" className="font-mono text-[11px] font-semibold fill-slate-500">b</text>
                  <circle cx="72" cy="48" r="21" className="fill-teal-50 stroke-teal-700" strokeWidth="2" />
                  <text x="72" y="52" textAnchor="middle" className="font-mono text-xs font-semibold fill-teal-800">q0</text>
                  <circle cx="248" cy="48" r="21" className="fill-white stroke-slate-400" strokeWidth="1.6" />
                  <circle cx="248" cy="48" r="16" fill="none" className="stroke-slate-400" strokeWidth="1.3" />
                  <text x="248" y="52" textAnchor="middle" className="font-mono text-xs font-semibold fill-slate-800">q1</text>
                </svg>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1.5">
                  Canvas
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">
                  Organic flow, zero clutter
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Double-click to add states, Shift-drag curved transitions, and auto-arrange graphs with obstacle-avoiding curves.
                </p>
              </div>
            </article>

            {/* Card 2: Regex Compiler */}
            <article className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-5 flex flex-col justify-center gap-3 min-h-[150px]">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-800">
                  <span className="inline-flex items-center gap-2 truncate">
                    <AppIcon icon={CodeIcon} size={14} className="text-teal-700" />
                    (aa+bb)(a+b)*(aba+bab)...
                  </span>
                  <span className="px-2 py-0.5 rounded bg-teal-700 text-white text-[10px] font-semibold">
                    DFA
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-500 px-1">
                  <span>Thompson → Subset → Minimize</span>
                  <span className="text-teal-700 font-semibold">25 states · 11ms</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1.5">
                  Regex Engine
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">
                  Choose DFA, NFA, or ε-NFA
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Compile regular expressions straight from the Studio regex bar into clean, interactive diagrams.
                </p>
              </div>
            </article>

            {/* Card 3: Wide Tape + Stack */}
            <article className="md:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1.5">
                  Simulation
                </p>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-950">
                  Step through every symbol and stack frame
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Watch active states, fired edges, NFA closures, and live pushdown stacks update in lockstep with the tape head.
                </p>
              </div>
              <div className="md:col-span-7 rounded-xl bg-[#0F172A] p-5 border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-teal-600 text-white">
                    <AppIcon icon={PlayIcon} size={14} />
                  </span>
                  {['a', 'a', 'a', 'b', 'b', 'b'].map((sym, i) => (
                    <span
                      key={i}
                      className={`w-8 h-8 rounded-md font-mono text-xs font-semibold flex items-center justify-center border ${
                        i === 2
                          ? 'bg-teal-500 border-teal-400 text-slate-950'
                          : i < 2
                          ? 'bg-slate-800/40 border-slate-800 text-slate-500'
                          : 'bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {sym}
                    </span>
                  ))}
                  <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-teal-500/15 border border-teal-500/30 font-mono text-[11px] text-teal-300">
                    <AppIcon icon={CheckmarkCircle02Icon} size={13} />
                    Accepted
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400 pt-2 border-t border-slate-800">
                  <AppIcon icon={Layers01Icon} size={14} className="text-teal-400" />
                  <span>PDA Stack:</span>
                  {['$', 'A', 'A', 'A'].map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </article>

            {/* Card 4: Batch Tests */}
            <article className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 space-y-2 font-mono text-xs">
                {[
                  { w: 'aaaaaaabbaba', ok: true },
                  { w: '11001010', ok: true },
                  { w: 'aabbb', ok: false },
                ].map((row) => (
                  <div
                    key={row.w}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200/70"
                  >
                    <span className="text-slate-800">{row.w}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        row.ok
                          ? 'bg-teal-50 text-teal-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {row.ok ? 'ACCEPT' : 'REJECT'}
                    </span>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1.5">
                  Verification
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">
                  Batch test runner
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Evaluate entire test suites at once and load any case onto the tape in one click.
                </p>
              </div>
            </article>

            {/* Card 5: Convert & Export */}
            <article className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 flex flex-wrap items-center justify-center gap-2 min-h-[140px]">
                {['ε-NFA → NFA', 'NFA → DFA', 'Minimize DFA', 'Export PNG', 'Export SVG', 'Share URL'].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-700"
                    >
                      <AppIcon icon={ArrowDataTransferHorizontalIcon} size={12} className="text-teal-700" />
                      {tag}
                    </span>
                  )
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1.5">
                  Toolkit
                </p>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">
                  Convert and export anywhere
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Transform automata formally and export crisp PNG, SVG, or JSON files from your browser.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* PRICING SECTION (ProductPacks harmonized) */}
      <ProductPacks />
    </div>
  );
}
