import React from 'react';

interface BrandLogoProps {
  /** Height of the unified brand lockup in px */
  height?: number;
  /** 'lockup' renders unified mark + wordmark in one SVG; 'icon' renders just the emblem */
  variant?: 'lockup' | 'icon';
  /** Use light ink for dark backgrounds (e.g. footer) */
  inverted?: boolean;
  className?: string;
}

/**
 * Unified Statecraft brand lockup — emblem and Space Grotesk wordmark rendered as one cohesive SVG.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  height = 30,
  variant = 'lockup',
  inverted = false,
  className = '',
}) => {
  const strokePrimary = inverted ? '#eef1e6' : 'currentColor';
  const nodeFill = inverted ? '#253019' : 'var(--brand-node-fill, #ffffff)';
  const accentRing = inverted ? '#5eead4' : '#0f766e';
  const accentDot = inverted ? '#99f6e4' : '#14b8a6';

  if (variant === 'icon') {
    return (
      <svg
        width={height}
        height={height}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 text-slate-900 dark:text-white ${className}`}
        aria-label="Statecraft"
      >
        <path d="M17.5 36 A18 18 0 0 1 28 17.5" stroke={strokePrimary} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M24.2 15.8 L29.6 17.2 L26.8 21.8 Z" fill={strokePrimary} />
        <path d="M41.5 22.5 A18 18 0 0 1 47 36.5" stroke={strokePrimary} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M50.2 33.8 L46.6 38.4 L43.4 33.8 Z" fill={strokePrimary} />
        <path d="M38.2 49.2 A18 18 0 0 1 23 47.4" stroke={strokePrimary} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M24 51.2 L21 46.2 L26.5 45.6 Z" fill={strokePrimary} />
        <circle cx="17" cy="43" r="7" fill={nodeFill} stroke={strokePrimary} strokeWidth="3.2" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="45.5" cy="44.5" r="7" fill={nodeFill} stroke={strokePrimary} strokeWidth="3.2" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="35.5" cy="17.5" r="9.2" fill={nodeFill} stroke={accentRing} strokeWidth="2.8" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="35.5" cy="17.5" r="5.6" fill="none" stroke={accentRing} strokeWidth="2.1" />
        <circle cx="35.5" cy="17.5" r="2.4" fill={accentDot} />
      </svg>
    );
  }

  const width = Math.round((height * 196) / 40);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 196 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none text-slate-900 dark:text-white ${className}`}
      role="img"
      aria-label="Statecraft"
    >
      {/* Emblem scaled cleanly into 36x36 on the left */}
      <g transform="translate(2, 2) scale(0.5625)">
        <path d="M17.5 36 A18 18 0 0 1 28 17.5" stroke={strokePrimary} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M24.2 15.8 L29.6 17.2 L26.8 21.8 Z" fill={strokePrimary} />
        <path d="M41.5 22.5 A18 18 0 0 1 47 36.5" stroke={strokePrimary} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M50.2 33.8 L46.6 38.4 L43.4 33.8 Z" fill={strokePrimary} />
        <path d="M38.2 49.2 A18 18 0 0 1 23 47.4" stroke={strokePrimary} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M24 51.2 L21 46.2 L26.5 45.6 Z" fill={strokePrimary} />
        <circle cx="17" cy="43" r="7" fill={nodeFill} stroke={strokePrimary} strokeWidth="3.4" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="45.5" cy="44.5" r="7" fill={nodeFill} stroke={strokePrimary} strokeWidth="3.4" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="35.5" cy="17.5" r="9.2" fill={nodeFill} stroke={accentRing} strokeWidth="2.9" className={inverted ? '' : 'fill-white dark:fill-slate-950'} />
        <circle cx="35.5" cy="17.5" r="5.6" fill="none" stroke={accentRing} strokeWidth="2.2" />
        <circle cx="35.5" cy="17.5" r="2.4" fill={accentDot} />
      </g>

      {/* Unified custom-kerned Space Grotesk wordmark */}
      <text
        x="44"
        y="27.5"
        fill={strokePrimary}
        fontFamily="'Space Grotesk', 'DM Sans', sans-serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="-0.045em"
      >
        State<tspan fill={accentRing}>craft</tspan>
      </text>
    </svg>
  );
};

export default BrandLogo;
