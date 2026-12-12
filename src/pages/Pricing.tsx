import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AppleIcon,
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  CloudIcon,
  CrownIcon,
  SmartPhone01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';
import { useAccount } from '../contexts/AccountContext';

const FREE_FEATURES = [
  'Interactive blueprint canvas for DFA, NFA, ε-NFA & PDA',
  'Inline regular expression compiler (DFA / NFA / ε-NFA)',
  'Step-by-step & animated tape simulation with PDA stack panel',
  'Subset construction, ε-elimination & DFA minimization',
  'Local browser workspace storage & JSON import/export',
  'Free web account creation — no credit card required',
];

const PRO_FEATURES = [
  'Everything in Free Web Studio',
  'Native iOS, iPadOS & macOS App Store companion app',
  'Cloud account sync across web and Apple devices',
  'Unlimited saved workspaces & custom example libraries',
  'High-resolution 4× PNG, SVG & publication-ready exports',
  'One-time $10 USD In-App Purchase — no recurring subscription',
];

export default function Pricing() {
  const { account, openAuthModal } = useAccount();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-16 lg:py-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300 mb-4">
            <AppIcon icon={CrownIcon} size={13} />
            Simple One-Time Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Free on the web.
            <br />
            <span className="text-teal-700 dark:text-teal-400">Upgrade to Pro for $10.</span>
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Create your free Statecraft account on the web today. Whenever you want Pro features,
            download the Statecraft app on the Apple App Store and upgrade with a single $10 USD
            In-App Purchase.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-6 items-stretch mb-16">
          {/* Free Tier */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Web Free
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  Browser Access
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mb-2">
                <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  $0
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">forever</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                Everything students and engineers need to build, compile, and test automata right
                inside the browser.
              </p>

              <ul className="space-y-3 mb-8">
                {FREE_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <AppIcon
                      icon={CheckmarkCircle02Icon}
                      size={17}
                      className="text-teal-600 dark:text-teal-400 mt-0.5"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => openAuthModal(account ? 'upgrade' : 'signup')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold transition-colors"
              >
                <AppIcon icon={UserCircleIcon} size={17} />
                <span>{account ? `Signed in as ${account.name}` : 'Create Free Web Account'}</span>
              </button>
              <Link
                to="/simulator"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                <span>Or open Studio without an account</span>
                <AppIcon icon={ArrowRight02Icon} size={13} />
              </Link>
            </div>
          </div>

          {/* Pro Tier ($10 USD App Store IAP) */}
          <div className="rounded-2xl border-2 border-teal-600 dark:border-teal-500 bg-[#111622] text-white p-8 flex flex-col justify-between relative shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-400">
                  Statecraft Pro
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  <AppIcon icon={AppleIcon} size={12} />
                  App Store IAP
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-4xl font-extrabold tracking-tight text-white">$10</span>
                <span className="text-sm text-slate-400">USD · one-time in-app purchase</span>
              </div>
              <p className="text-sm text-slate-300 mb-6">
                Unlock Pro across your web account and native Apple devices with a single purchase
                inside the App Store app.
              </p>

              <ul className="space-y-3 mb-8">
                {PRO_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <AppIcon
                      icon={CheckmarkCircle02Icon}
                      size={17}
                      className="text-teal-400 mt-0.5"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => openAuthModal('upgrade')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors shadow-sm"
              >
                <AppIcon icon={AppleIcon} size={17} />
                <span>Upgrade via App Store ($10)</span>
              </button>
              <p className="text-[11px] text-center text-slate-400">
                Requires downloading Statecraft on the App Store &amp; signing in with your web account.
              </p>
            </div>
          </div>
        </div>

        {/* 3-Step App Store Upgrade Explainer */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-7 sm:p-9">
          <div className="mb-6">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              How Upgrading Works
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
              Start on the web, unlock Pro on the App Store
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3">
                <AppIcon icon={UserCircleIcon} size={19} />
              </div>
              <div className="font-mono text-[11px] text-teal-700 dark:text-teal-400 font-semibold mb-1">
                STEP 01
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Create your web account
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign up for free in your browser and start building DFAs, NFAs, and PDAs right away.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3">
                <AppIcon icon={SmartPhone01Icon} size={19} />
              </div>
              <div className="font-mono text-[11px] text-teal-700 dark:text-teal-400 font-semibold mb-1">
                STEP 02
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Download on the App Store
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Install the Statecraft iOS/macOS app from the Apple App Store and log in with the
                same email.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3">
                <AppIcon icon={CloudIcon} size={19} />
              </div>
              <div className="font-mono text-[11px] text-teal-700 dark:text-teal-400 font-semibold mb-1">
                STEP 03
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Unlock Pro everywhere ($10)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Complete the one-time $10 USD In-App Purchase inside the app — your Pro status syncs
                automatically back to the web.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
