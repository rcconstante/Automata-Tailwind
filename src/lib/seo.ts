import { useEffect } from 'react';
import { ARTICLES } from '../pages/Articles';

const SITE_ORIGIN = 'https://automatastudio.me';

interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
}

function getSeoForRoute(pathname: string): RouteSeoMeta {
  if (pathname === '/simulator') {
    return {
      title: 'Automata Studio — DFA, NFA, PDA, TM & CFG Simulator',
      description:
        'Interactive visual studio to build and simulate DFA, NFA, ε-NFA, PDA, Mealy/Moore, multi-tape Turing Machines, and CFG parse trees live in your browser.',
      canonicalPath: '/simulator',
    };
  }
  if (pathname === '/learn') {
    return {
      title: 'Learn Automata Theory — DFA, NFA, PDA, TM & CFG | Statecraft',
      description:
        'Interactive study modules covering deterministic & nondeterministic finite automata, Thompson construction, minimization, pushdown automata, and Turing machines.',
      canonicalPath: '/learn',
    };
  }
  if (pathname === '/articles') {
    return {
      title: 'Automata Theory Guides & Algorithms | Statecraft',
      description:
        'Concise visual field notes on subset construction, regex-to-minimal-DFA compilation, pushdown automata stacks, and formal language equivalence proofs.',
      canonicalPath: '/articles',
    };
  }
  if (pathname.startsWith('/article/')) {
    const slug = pathname.slice('/article/'.length);
    const article = ARTICLES.find((a) => a.id === slug);
    if (article) {
      return {
        title: `${article.title} | Statecraft`,
        description: article.excerpt.slice(0, 160),
        canonicalPath: `/article/${article.id}`,
      };
    }
  }
  if (pathname === '/terms') {
    return {
      title: 'Terms of Service | Statecraft',
      description:
        'Terms of Service for Statecraft — free, open-source visual automata studio at automatastudio.me.',
      canonicalPath: '/terms',
      robots: 'noindex, follow',
    };
  }
  if (pathname === '/privacy') {
    return {
      title: 'Privacy Policy | Statecraft',
      description:
        'Privacy Policy for Statecraft — local-first browser automata workspace with zero third-party ad tracking.',
      canonicalPath: '/privacy',
      robots: 'noindex, follow',
    };
  }

  return {
    title: 'Statecraft — Automata Studio (DFA, NFA, PDA, TM & CFG)',
    description:
      'Free open-source automata simulator for DFA, NFA, PDA, Mealy/Moore, Turing Machines & CFG parse trees. Build, convert, and trace machines in your browser.',
    canonicalPath: '/',
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Keeps per-route document title, meta description, self-referencing canonical URL,
 * robots directive, and Open Graph / Twitter metadata synchronized across SPA routes.
 */
export function useRouteSeo(pathname: string) {
  useEffect(() => {
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const meta = getSeoForRoute(cleanPath);
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots ?? 'index, follow');

    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);

    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);

    let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonicalUrl);
  }, [pathname]);
}
