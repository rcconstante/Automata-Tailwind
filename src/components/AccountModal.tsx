import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cancel01Icon,
  CheckmarkBadge01Icon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';
import { BrandLogo } from './BrandLogo';
import { StoreBadges } from './StoreBadges';
import { useAccount } from '../contexts/AccountContext';

export default function AccountModal() {
  const { authModalOpen, closeAuthModal } = useAccount();
  const navigate = useNavigate();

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Accounts Coming Soon"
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

        <div className="p-7 sm:p-8 text-center space-y-5">
          <div className="flex flex-col items-center">
            <div className="bg-white p-3.5 rounded-2xl shadow-md mb-4 border border-slate-200/80">
              <BrandLogo variant="icon" height={40} />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/90 font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-800 mb-3">
              <AppIcon icon={SparklesIcon} size={12} className="text-amber-600" />
              Coming Soon
            </span>
            <h3 className="text-2xl font-bold tracking-[-0.03em] text-slate-950">
              Accounts &amp; Cloud Sync
            </h3>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed max-w-sm">
              Sign in and cross-device cloud sync are launching soon. For now, every single Studio
              feature is <strong>100% free</strong> with no account required.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F0FDFA] border border-teal-200/80 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
              <AppIcon icon={CheckmarkBadge01Icon} size={15} className="text-teal-700 shrink-0" />
              <span>Workspaces save automatically in your browser</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
              <AppIcon icon={CheckmarkBadge01Icon} size={15} className="text-teal-700 shrink-0" />
              <span>Export JSON, LaTeX, DOT, SVG, PNG &amp; compact share links</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
              <AppIcon icon={CheckmarkBadge01Icon} size={15} className="text-teal-700 shrink-0" />
              <span>DFA, NFA, PDA, Mealy, Moore, Turing Machines &amp; CFG unlocked</span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={() => {
                closeAuthModal();
                navigate('/simulator');
              }}
              className="w-full h-11 px-5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              Open Studio Free
            </button>
            <StoreBadges variant="landing" />
          </div>
        </div>
      </div>
    </div>
  );
}
