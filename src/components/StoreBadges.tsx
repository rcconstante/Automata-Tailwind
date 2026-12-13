import React, { useEffect, useState } from 'react';
import { GithubIcon, StarIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';

interface StoreBadgesProps {
  /** 'landing' for hero/marketing badges; 'floating' for compact bottom-right pill */
  variant?: 'landing' | 'floating';
  /** Keep floating label compact below 2xl (prevents crowding beside the Studio bottom dock) */
  compactOnXl?: boolean;
  className?: string;
}

export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/rcconstante?l=en';
export const GITHUB_REPO_URL = 'https://github.com/rcconstante/Automata-Tailwind';
const GITHUB_API_URL = 'https://api.github.com/repos/rcconstante/Automata-Tailwind';
const STARS_CACHE_KEY = 'statecraft_gh_stars_v1';

/**
 * Official Buy Me a Coffee cup mark (scaled cleanly for crisp legibility).
 */
export function BuyMeACoffeeIcon({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 884 1279"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M791.109 297.518L790.231 297.002L788.201 296.383C776.625 292.842 753.021 290.98 730.923 290.98C696.469 290.98 666.03 295.44 652.008 298.081L671.81 171.815C675.291 149.61 658.105 129.514 635.635 129.514H247.375C224.906 129.514 207.72 149.61 211.2 171.815L231.011 298.128C217.078 295.487 186.578 290.98 152.087 290.98C129.99 290.98 106.386 292.842 94.8099 296.383L92.7798 297.002L91.9016 297.518C42.1924 326.731 11.4258 380.663 11.4258 438.497C11.4258 499.784 44.1014 555.027 96.7623 584.56L108.999 591.421L176.298 1085.08C186.114 1157.09 247.624 1210.8 320.303 1210.8H562.707C635.387 1210.8 696.897 1157.09 706.713 1085.08L774.012 591.421L786.248 584.56C838.909 555.027 871.585 499.784 871.585 438.497C871.585 380.663 840.818 326.731 791.109 297.518Z"
        fill="#FFDD00"
      />
      <path
        d="M791.109 297.518L790.231 297.002L788.201 296.383C776.625 292.842 753.021 290.98 730.923 290.98C696.469 290.98 666.03 295.44 652.008 298.081L671.81 171.815C675.291 149.61 658.105 129.514 635.635 129.514H247.375C224.906 129.514 207.72 149.61 211.2 171.815L231.011 298.128C217.078 295.487 186.578 290.98 152.087 290.98C129.99 290.98 106.386 292.842 94.8099 296.383L92.7798 297.002L91.9016 297.518C42.1924 326.731 11.4258 380.663 11.4258 438.497C11.4258 499.784 44.1014 555.027 96.7623 584.56L108.999 591.421L176.298 1085.08C186.114 1157.09 247.624 1210.8 320.303 1210.8H562.707C635.387 1210.8 696.897 1157.09 706.713 1085.08L774.012 591.421L786.248 584.56C838.909 555.027 871.585 499.784 871.585 438.497C871.585 380.663 840.818 326.731 791.109 297.518Z"
        stroke="#0F172A"
        strokeWidth="44"
        strokeLinejoin="round"
      />
      <path
        d="M174 366H710L648 1058C642.5 1114 596 1156 540 1156H344C288 1156 241.5 1114 236 1058L174 366Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="42"
        strokeLinejoin="round"
      />
      <path
        d="M236 620C315 588 385 656 442 630C510 598 585 592 652 622L618 1044C614 1086 579 1118 536 1118H348C305 1118 270 1086 266 1044L236 620Z"
        fill="#FFDD00"
      />
      <path
        d="M92 318C92 276 126 242 168 242H716C758 242 792 276 792 318V364C792 384 776 400 756 400H128C108 400 92 384 92 364V318Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="42"
        strokeLinejoin="round"
      />
      <path
        d="M214 148C214 114 242 86 276 86H608C642 86 670 114 670 148V242H214V148Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="42"
        strokeLinejoin="round"
      />
      <path
        d="M366 780C366 730 412 708 442 746C472 708 518 730 518 780C518 836 442 894 442 894C442 894 366 836 366 780Z"
        fill="#0F172A"
      />
    </svg>
  );
}

let memoryStars: number | null = null;
let inflightRequest: Promise<number | null> | null = null;

function useGitHubStars(): number | null {
  const [stars, setStars] = useState<number | null>(() => {
    if (memoryStars !== null) return memoryStars;
    try {
      const raw = sessionStorage.getItem(STARS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { count: number; ts: number };
        if (typeof parsed.count === 'number' && Date.now() - parsed.ts < 10 * 60 * 1000) {
          memoryStars = parsed.count;
          return parsed.count;
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  useEffect(() => {
    if (memoryStars !== null) {
      setStars(memoryStars);
      return;
    }
    let active = true;
    if (!inflightRequest) {
      inflightRequest = fetch(GITHUB_API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const count = typeof data?.stargazers_count === 'number' ? data.stargazers_count : null;
          if (count !== null) {
            memoryStars = count;
            try {
              sessionStorage.setItem(STARS_CACHE_KEY, JSON.stringify({ count, ts: Date.now() }));
            } catch {
              // ignore
            }
          }
          return count;
        })
        .catch(() => null);
    }

    inflightRequest.then((count) => {
      if (active && count !== null) setStars(count);
    });
    return () => {
      active = false;
    };
  }, []);

  return stars;
}

function formatStarCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export const StoreBadges: React.FC<StoreBadgesProps> = ({
  variant = 'landing',
  compactOnXl = false,
  className = '',
}) => {
  const stars = useGitHubStars();

  if (variant === 'floating') {
    return (
      <div
        className={`flex items-center gap-1 p-1.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-[0_10px_30px_rgba(15,23,42,0.12)] ${className}`}
      >
        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-[#FFDD00] hover:bg-[#f5d300] transition-colors shadow-xs"
          title="Support Statecraft on Buy Me a Coffee"
        >
          <BuyMeACoffeeIcon size={20} />
          {compactOnXl ? (
            <>
              <span className="hidden 2xl:inline">Buy me a coffee</span>
              <span className="2xl:hidden">Coffee</span>
            </>
          ) : (
            <span>Buy me a coffee</span>
          )}
        </a>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Star Statecraft on GitHub"
        >
          <AppIcon icon={GithubIcon} size={15} />
          <span className={compactOnXl ? 'hidden 2xl:inline' : ''}>Star</span>
          {stars !== null && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
              <AppIcon icon={StarIcon} size={10} className="text-amber-500" />
              {formatStarCount(stars)}
            </span>
          )}
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-center gap-3 ${className}`}>
      <a
        href={BUY_ME_A_COFFEE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full border border-amber-300/90 bg-[#FFDD00] hover:bg-[#f5d300] text-slate-950 transition-colors shadow-xs"
      >
        <BuyMeACoffeeIcon size={24} />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-800/80">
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
        className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-900 transition-colors shadow-xs"
      >
        <AppIcon icon={GithubIcon} size={20} className="text-slate-950" />
        <span className="flex flex-col text-left leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
            100% Free &amp; MIT
          </span>
          <span className="text-xs font-bold tracking-tight text-slate-950 mt-0.5">
            Star on GitHub
          </span>
        </span>
        {stars !== null && (
          <span className="ml-0.5 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 border border-slate-200/90 font-mono text-[11px] font-bold text-slate-800 tabular-nums">
            <AppIcon icon={StarIcon} size={11} className="text-amber-500" />
            {formatStarCount(stars)}
          </span>
        )}
      </a>
    </div>
  );
};

export default StoreBadges;
