import React from 'react';

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 28,
  showWordmark = true,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        {/* Curved transition arcs */}
        <path
          d="M17.5 36 A18 18 0 0 1 28 17.5"
          className="stroke-slate-900 dark:stroke-slate-100"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M24.2 15.8 L29.6 17.2 L26.8 21.8 Z"
          className="fill-slate-900 dark:fill-slate-100"
        />
        <path
          d="M41.5 22.5 A18 18 0 0 1 47 36.5"
          className="stroke-slate-900 dark:stroke-slate-100"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M50.2 33.8 L46.6 38.4 L43.4 33.8 Z"
          className="fill-slate-900 dark:fill-slate-100"
        />
        <path
          d="M38.2 49.2 A18 18 0 0 1 23 47.4"
          className="stroke-slate-900 dark:stroke-slate-100"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M24 51.2 L21 46.2 L26.5 45.6 Z"
          className="fill-slate-900 dark:fill-slate-100"
        />

        {/* Lower states */}
        <circle
          cx="17"
          cy="43"
          r="7"
          className="fill-white dark:fill-slate-900 stroke-slate-900 dark:stroke-slate-100"
          strokeWidth="3.2"
        />
        <circle
          cx="45.5"
          cy="44.5"
          r="7"
          className="fill-white dark:fill-slate-900 stroke-slate-900 dark:stroke-slate-100"
          strokeWidth="3.2"
        />

        {/* Top accepting double-ring state */}
        <circle
          cx="35.5"
          cy="17.5"
          r="9.2"
          className="fill-white dark:fill-slate-900 stroke-teal-700 dark:stroke-teal-400"
          strokeWidth="2.8"
        />
        <circle
          cx="35.5"
          cy="17.5"
          r="5.6"
          fill="none"
          className="stroke-teal-700 dark:stroke-teal-400"
          strokeWidth="2.1"
        />
        <circle cx="35.5" cy="17.5" r="2.4" fill="#14B8A6" />
      </svg>

      {showWordmark && (
        <span className="font-semibold tracking-tight text-slate-900 dark:text-white text-[17px] leading-none">
          state<span className="text-teal-700 dark:text-teal-400">craft</span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
