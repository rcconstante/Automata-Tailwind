import React from 'react';
import { AppleIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';

interface StoreBadgesProps {
  /** 'landing' for hero/marketing badges; 'floating' for compact Studio bottom-right pill */
  variant?: 'landing' | 'floating';
  className?: string;
}

const APP_STORE_URL = 'https://apps.apple.com/';
const GOOGLE_PLAY_URL = 'https://play.google.com/store';

function GooglePlayMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.33V3.144c0-.52.23-.99.61-1.33z"
        fill="#32BBFF"
      />
      <path
        d="M17.34 8.454L13.793 12l3.547 3.546 3.997-2.275c.884-.503.884-1.789 0-2.292l-3.997-2.525z"
        fill="#FFCE00"
      />
      <path
        d="M3.61 22.186L13.793 12l3.547 3.546-11.882 6.762c-.7.398-1.456.256-1.848-.122z"
        fill="#F04E45"
      />
      <path
        d="M17.34 8.454L5.458 1.692c-.7-.398-1.456-.256-1.848.122L13.793 12l3.547-3.546z"
        fill="#32D74B"
      />
    </svg>
  );
}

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
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Download Statecraft on the App Store"
        >
          <AppIcon icon={AppleIcon} size={14} />
          <span>App Store</span>
        </a>
        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
        <a
          href={GOOGLE_PLAY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Get Statecraft on Google Play"
        >
          <GooglePlayMark size={13} />
          <span>Google Play</span>
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2.5 ${className}`}>
      <a
        href={APP_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-900 transition-colors shadow-xs"
      >
        <AppIcon icon={AppleIcon} size={18} className="text-slate-950" />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
            Download on the
          </span>
          <span className="text-xs font-bold tracking-tight text-slate-950 mt-0.5">
            App Store
          </span>
        </span>
      </a>

      <a
        href={GOOGLE_PLAY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-900 transition-colors shadow-xs"
      >
        <GooglePlayMark size={17} />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
            Get it on
          </span>
          <span className="text-xs font-bold tracking-tight text-slate-950 mt-0.5">
            Google Play
          </span>
        </span>
      </a>
    </div>
  );
};

export default StoreBadges;
