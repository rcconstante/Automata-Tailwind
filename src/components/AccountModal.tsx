import React, { useEffect } from 'react';
import {
  AppleIcon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CrownIcon,
  SmartPhone01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';
import { LightLogin } from './ui/sign-in';
import { useAccount } from '../contexts/AccountContext';

export default function AccountModal() {
  const {
    account,
    authModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    signOut,
  } = useAccount();

  // Close on Escape and lock background scroll while open
  useEffect(() => {
    if (!authModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const isAuthView =
    !account && (authModalTab === 'signin' || authModalTab === 'signup' || authModalTab === 'forgot');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={account ? 'Your Statecraft Account' : 'Statecraft Account'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onMouseDown={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-150"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <AppIcon icon={Cancel01Icon} size={16} />
        </button>

        {isAuthView ? (
          <LightLogin
            mode={authModalTab}
            onModeChange={setAuthModalTab}
            onSuccess={closeAuthModal}
          />
        ) : account ? (
          <div className="p-7 sm:p-8 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 mb-1">
                Account
              </p>
              <h3 className="text-xl font-bold tracking-tight text-slate-950">
                Your Statecraft Account
              </h3>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-950 truncate">{account.name}</div>
                <div className="text-xs text-slate-500 truncate">{account.email}</div>
              </div>
              <span
                className={`px-3 py-1 rounded-full font-mono text-[11px] font-semibold shrink-0 ${
                  account.plan === 'pro'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {account.plan === 'pro' ? 'PRO PLAN' : 'FREE PLAN'}
              </span>
            </div>

            {account.plan === 'free' && (
              <div className="p-5 rounded-2xl border border-teal-200/80 bg-[#F0FDFA] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-950">
                    <AppIcon icon={CrownIcon} size={16} className="text-teal-700" />
                    Upgrade to Pro — $10
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-700 text-white font-semibold">
                    One-time IAP
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Download <strong>Statecraft</strong> on the Apple App Store, sign in with{' '}
                  <span className="font-mono text-slate-800">{account.email}</span>, and complete
                  the one-time $10 In-App Purchase to unlock Pro across web and Apple devices.
                </p>
                <ol className="space-y-1.5 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <AppIcon icon={CheckmarkBadge01Icon} size={14} className="text-teal-700" />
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
                  className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                >
                  <AppIcon icon={AppleIcon} size={16} />
                  <span>Get Statecraft on the App Store</span>
                </a>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-mono text-slate-400">
                {account.provider === 'supabase' ? 'Synced via Supabase' : 'Local preview session'}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  setAuthModalTab('signin');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="p-7 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F0FDFA] border border-teal-200/80 text-teal-700 flex items-center justify-center shrink-0">
                <AppIcon icon={CrownIcon} size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold tracking-tight text-slate-950">
                  Upgrade to Statecraft Pro
                </h3>
                <p className="text-xs text-slate-500">$10 USD one-time via the Apple App Store</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Create your free web account first. When you&rsquo;re ready to upgrade, download{' '}
                <strong>Statecraft</strong> on the Apple App Store, sign in with your account, and
                complete the $10 one-time In-App Purchase.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setAuthModalTab('signup')}
                className="w-full h-11 px-5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
              >
                Step 1: Create Free Web Account
              </button>
              <a
                href="https://apps.apple.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors"
              >
                <AppIcon icon={AppleIcon} size={16} />
                <span>Step 2: Download on the App Store</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
