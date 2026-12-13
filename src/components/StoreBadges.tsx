import React from 'react';
import { Coffee01Icon, GithubIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';

interface StoreBadgesProps {
  /** 'landing' for hero/marketing badges; 'floating' for compact Studio bottom-right pill */
  variant?: 'landing' | 'floating';
  className?: string;
}

export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/rcconstante?l=en';
export const GITHUB_REPO_URL = 'https://github.com/rcconstante/Automata-Tailwind';

export const StoreBadges: React.FC<StoreBadgesProps> = ({
  variant = 'landing',
  className = '',
}) => {
  if (variant === 'floating') {
    return (
      <div
        className={`flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_8px_28px_rgba(15,23,42,0.08)] ${className}`}
      >
        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors"
          title="Support Statecraft on Buy Me a Coffee"
        >
          <AppIcon icon={Coffee01Icon} size={14} className="text-amber-600 dark:text-amber-400" />
          <span>Buy me a coffee</span>
        </a>
        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Star Statecraft on GitHub"
        >
          <AppIcon icon={GithubIcon} size={14} />
          <span>GitHub</span>
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2.5 ${className}`}>
      <a
        href={BUY_ME_A_COFFEE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-amber-200/90 bg-amber-50/70 hover:bg-amber-100/80 hover:border-amber-300 text-slate-950 transition-colors shadow-xs"
      >
        <AppIcon icon={Coffee01Icon} size={18} className="text-amber-600" />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wider text-amber-800/80">
            Support open source
          </span>
          <span className="text-xs font-bold tracking-tight text-slate-950 mt-0.5">
            Buy Me a Coffee
          </span>
        </span>
      </a>

      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-900 transition-colors shadow-xs"
      >
        <AppIcon icon={GithubIcon} size={18} className="text-slate-950" />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
            100% Free &amp; MIT
          </span>
          <span className="text-xs font-bold tracking-tight text-slate-950 mt-0.5">
            Star on GitHub
          </span>
        </span>
      </a>
    </div>
  );
};

export default StoreBadges;
