import React, { useState } from 'react';
import {
  AppleIcon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CrownIcon,
  SmartPhone01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';
import { useAccount } from '../contexts/AccountContext';

export default function AccountModal() {
  const {
    account,
    authModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    signUp,
    signIn,
    signOut,
  } = useAccount();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    if (authModalTab === 'signup') {
      signUp(name, email);
    } else {
      signIn(email);
    }
    setAuthModalTab('upgrade');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onMouseDown={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <AppIcon
                icon={authModalTab === 'upgrade' ? CrownIcon : UserCircleIcon}
                size={18}
              />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {account
                  ? 'Your Statecraft Account'
                  : authModalTab === 'signin'
                  ? 'Sign in to Statecraft'
                  : authModalTab === 'upgrade'
                  ? 'Upgrade to Pro ($10 USD)'
                  : 'Create Free Web Account'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {account
                  ? `${account.email} · ${account.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}`
                  : 'Use free on the web · Upgrade anytime via the App Store'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <AppIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="p-5">
          {account ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {account.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {account.email}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                  FREE PLAN
                </span>
              </div>

              <div className="p-4 rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/50 dark:bg-teal-950/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300">
                    <AppIcon icon={CrownIcon} size={15} />
                    Upgrade to Pro — $10 USD
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-teal-600 text-white">
                    One-time IAP
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Upgrades are handled securely through Apple In-App Purchase. Download the{' '}
                  <strong>Statecraft</strong> app on the App Store, sign in with{' '}
                  <span className="font-mono">{account.email}</span>, and purchase Pro ($10 USD)
                  to unlock cloud sync and Pro tools everywhere.
                </p>
                <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <AppIcon icon={CheckmarkBadge01Icon} size={14} className="text-teal-600 dark:text-teal-400" />
                    <span>1. Web account created ({account.email})</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <AppIcon icon={SmartPhone01Icon} size={14} className="text-slate-400" />
                    <span>2. Download Statecraft from the Apple App Store</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <AppIcon icon={AppleIcon} size={14} className="text-slate-400" />
                    <span>3. Sign in &amp; complete the $10 In-App Purchase</span>
                  </li>
                </ol>
                <a
                  href="https://apps.apple.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <AppIcon icon={AppleIcon} size={16} />
                  <span>Get Statecraft on the App Store</span>
                </a>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setAuthModalTab('signin');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : authModalTab === 'upgrade' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    How Pro Upgrade Works
                  </span>
                  <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                    $10 USD
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Create your free account on the web first. When you&rsquo;re ready to upgrade,
                  download <strong>Statecraft</strong> on the Apple App Store, sign in with your
                  account, and complete the one-time $10 In-App Purchase.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setAuthModalTab('signup')}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold transition-colors"
                >
                  Step 1: Create Free Web Account
                </button>
                <a
                  href="https://apps.apple.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
                >
                  <AppIcon icon={AppleIcon} size={15} />
                  <span>Step 2: Download on the App Store</span>
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setAuthModalTab('signup')}
                  className={`py-1.5 rounded-lg transition-colors ${
                    authModalTab === 'signup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalTab('signin')}
                  className={`py-1.5 rounded-lg transition-colors ${
                    authModalTab === 'signin'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {authModalTab === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  required
                />
              </div>

              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold transition-colors"
              >
                {authModalTab === 'signup' ? 'Create Free Account' : 'Sign In'}
              </button>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                Free forever on the web. Upgrade to Pro ($10) anytime inside the iOS/macOS App Store app.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
