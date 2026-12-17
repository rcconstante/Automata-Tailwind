/**
 * Post-build SEO Static Route Generator (Zero-UI-Impact SPA Prerender Headers & JSON-LD).
 *
 * Emits route-specific HTML files under dist/<route>/index.html so search engines,
 * social link previews (Discord/X/Reddit/LinkedIn), and AI crawlers (GPTBot/PerplexityBot)
 * receive unique <title>, <meta name="description">, self-referencing <link rel="canonical">,
 * Open Graph/Twitter tags, route-specific JSON-LD schemas, and semantic <noscript> fallbacks
 * with HTTP 200 — without altering React's client-side UI or behavior.
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://automatastudio.me';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

const ROUTES = [
  {
    route: '/simulator',
    title: 'Automata Studio — DFA, NFA, PDA, TM & CFG Simulator',
    description:
      'Interactive visual studio to build and simulate DFA, NFA, ε-NFA, PDA, Mealy/Moore, multi-tape Turing Machines, and CFG parse trees live in your browser.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Statecraft Automata Studio',
      url: `${ORIGIN}/simulator`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description:
        'Interactive visual automata workbench supporting DFA, NFA, ε-NFA, PDA, Mealy & Moore transducers, 1–3 tape Turing Machines, CFG/CNF/CYK/Earley parse trees, and formal equivalence proofs.',
    },
    noscriptHtml:
      '<h1>Statecraft Automata Studio</h1><p>Interactive browser simulator and structural validator for DFA, NFA, ε-NFA, Pushdown Automata (PDA), Mealy &amp; Moore transducers, 1–3 Tape Turing Machines, Regular Expressions, and Context-Free Grammars (CNF, CYK, Earley, Parse Trees).</p><ul><li>Real-time validation: missing DFA transitions, nondeterministic duplicate edges, invalid ε-transitions, unreachable states, and dead/trap state detection.</li><li>Conversions &amp; Walkthroughs: Thompson RegEx construction, ε-NFA to NFA, Subset Construction (NFA to DFA), Myhill–Nerode DFA Minimization, Mealy ↔ Moore, and CFG ↔ PDA.</li><li>Formal Proofs: Exact DFA equivalence checking with shortest counterexample string, Complement, Union, Intersection, Difference, Symmetric Difference, Reverse, and GNFA DFA-to-RegEx extraction.</li><li>Batch string testing, live δ transition table, Undo/Redo, 2× PNG, SVG, LaTeX/TikZ, Graphviz DOT, JSON, and compact share URLs.</li></ul><p>Open-source MIT repository: <a href="https://github.com/rcconstante/Automata-Tailwind">github.com/rcconstante/Automata-Tailwind</a>.</p>',
  },
  {
    route: '/learn',
    title: 'Learn Automata Theory — DFA, NFA, PDA, TM & CFG | Statecraft',
    description:
      'Interactive study modules covering deterministic & nondeterministic finite automata, Thompson construction, minimization, pushdown automata, and Turing machines.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: 'Interactive Automata Theory & Formal Languages',
      url: `${ORIGIN}/learn`,
      provider: { '@type': 'Organization', name: 'Statecraft', url: ORIGIN },
      isAccessibleForFree: true,
      description:
        'Hands-on modules covering DFA, NFA, ε-NFA, regular expressions, subset construction, DFA minimization, PDA, Mealy/Moore machines, Turing Machines, and Context-Free Grammars.',
    },
    noscriptHtml:
      '<h1>Learn Automata Theory</h1><p>Structured study modules for DFA, NFA, ε-NFA, Pushdown Automata, Turing Machines, Regular Expressions, and Context-Free Grammars.</p>',
  },
  {
    route: '/articles',
    title: 'Automata Theory Guides & Algorithms | Statecraft',
    description:
      'Visual guides on subset construction, regex-to-DFA compilation, PDA stacks, multi-tape Turing Machines, Mealy vs Moore transducers, CFG CNF/CYK, and DFA equivalence.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Automata Theory Guides & Algorithms',
      url: `${ORIGIN}/articles`,
      description:
        'In-depth computer science articles covering finite automata, pushdown automata, Turing machines, transducers, and context-free grammars.',
    },
    noscriptHtml:
      '<h1>Automata Theory Guides &amp; Algorithms</h1><p>Visual field notes on subset construction, Thompson regex compilation, PDA stacks, Turing Machines, Mealy/Moore transducers, CFG CNF/CYK parse trees, and GNFA state elimination.</p>',
  },
  {
    route: '/article/subset-construction-explained',
    title: 'How Subset Construction Turns Any NFA into a DFA | Statecraft',
    description:
      'A clear geometric intuition for why nondeterministic finite automata add convenience without increasing expressive power, with interactive NFA-to-DFA conversion.',
    datePublished: '2026-10-01',
    article: true,
    noscriptHtml:
      '<h1>How Subset Construction Turns Any NFA into a DFA</h1><p>Learn how ε-closure and powerset subset construction determinize any NFA or ε-NFA into an equivalent DFA.</p>',
  },
  {
    route: '/article/regular-expressions-to-minimal-dfa',
    title: 'From Regular Expressions to Minimal DFAs | Statecraft',
    description:
      'Walk through the three-stage compiler pipeline: recursive-descent regex parsing, Thompson ε-NFA construction, subset construction, and Myhill-Nerode minimization.',
    datePublished: '2026-09-01',
    article: true,
    noscriptHtml:
      '<h1>From Regular Expressions to Minimal DFAs</h1><p>Step through recursive-descent parsing, Thompson construction, subset construction, and partition refinement minimization.</p>',
  },
  {
    route: '/article/understanding-pushdown-automata',
    title: 'Pushdown Automata & Stacks Explained | Statecraft',
    description:
      'Why finite automata fail on balanced delimiters like aⁿbⁿ, and how adding a single LIFO stack unlocks context-free languages with live PDA stack tracing.',
    datePublished: '2026-08-01',
    article: true,
    noscriptHtml:
      '<h1>Beyond Regular Languages: Pushdown Automata &amp; Stacks</h1><p>Understand LIFO stack transitions (input, pop → push) and why PDAs recognize context-free languages like aⁿbⁿ.</p>',
  },
  {
    route: '/article/turing-machine-simulator-guide',
    title: 'Single-Tape & Multi-Tape Turing Machine Guide | Statecraft',
    description:
      'How Turing Machine read/write heads, blank symbols (␣), multi-tape transitions (1–3 tapes), and infinite-loop cycle detection work step by step.',
    datePublished: '2026-12-13',
    article: true,
    noscriptHtml:
      '<h1>Single-Tape &amp; Multi-Tape Turing Machine Simulation Guide</h1><p>Explore unbounded bidirectional tapes, L/R/S head moves, 2-tape palindrome recognition, and cycle detection.</p>',
  },
  {
    route: '/article/cfg-cnf-cyk-parse-trees-guide',
    title: 'CFG to CNF Conversion, CYK Table & Parse Trees | Statecraft',
    description:
      'Transform any Context-Free Grammar into Chomsky Normal Form in 5 stages, run O(n³) CYK dynamic programming, and visualize Earley ambiguity parse trees.',
    datePublished: '2026-12-13',
    article: true,
    noscriptHtml:
      '<h1>Context-Free Grammars: CNF Conversion, CYK Table &amp; Parse Trees</h1><p>Convert CFGs into Chomsky Normal Form in 5 stages, inspect CYK DP tables, detect ambiguity with Earley parsing, and convert CFG ↔ PDA.</p>',
  },
  {
    route: '/article/mealy-vs-moore-machines-guide',
    title: 'Mealy vs. Moore Machines: Transducers & Conversion | Statecraft',
    description:
      'Compare edge-output Mealy transducers against state-output Moore machines, trace live output ribbons, and convert between Mealy and Moore via state splitting.',
    datePublished: '2026-12-13',
    article: true,
    noscriptHtml:
      '<h1>Mealy vs. Moore Machines: Output Transducers &amp; Conversions</h1><p>Compare edge-output Mealy machines with state-output Moore machines and convert between them interactively.</p>',
  },
  {
    route: '/article/dfa-equivalence-and-state-elimination',
    title: 'DFA Equivalence Checker & GNFA RegEx Extraction | Statecraft',
    description:
      'Use product construction BFS to prove L(A) = L(B) with shortest counterexamples, compute Boolean closure ops, and extract RegEx via GNFA state elimination.',
    datePublished: '2026-12-13',
    article: true,
    noscriptHtml:
      '<h1>Proving DFA Equivalence &amp; Extracting RegEx via GNFA</h1><p>Check whether two DFAs accept the exact same language with shortest counterexample strings, plus Complement, Union, Intersection, Reverse, and GNFA DFA-to-RegEx.</p>',
  },
  {
    route: '/privacy',
    title: 'Privacy Policy | Statecraft',
    description:
      'Privacy Policy for Statecraft — local-first browser automata workspace with zero third-party ad tracking.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Privacy Policy — Statecraft',
      url: `${ORIGIN}/privacy`,
      description:
        'Privacy Policy for Statecraft — local-first browser automata workspace with zero third-party ad tracking.',
    },
    noscriptHtml:
      '<h1>Privacy Policy</h1><p>Statecraft is a local-first, MIT open-source automata workbench at automatastudio.me. Automata designs and simulations run locally in your browser with zero third-party ad tracking.</p>',
  },
  {
    route: '/terms',
    title: 'Terms of Service | Statecraft',
    description:
      'Terms of Service for Statecraft — free, open-source visual automata studio at automatastudio.me.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Terms of Service — Statecraft',
      url: `${ORIGIN}/terms`,
      description:
        'Terms of Service for Statecraft — free, open-source visual automata studio at automatastudio.me.',
    },
    noscriptHtml:
      '<h1>Terms of Service</h1><p>Statecraft (automatastudio.me) is a free, MIT-licensed open-source educational and visual automata studio provided as-is for learning, teaching, and formal language experimentation.</p>',
  },
];

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildArticleSchema(item) {
  const url = `${ORIGIN}${item.route}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: item.title.replace(/\s*\|\s*Statecraft$/, ''),
        description: item.description,
        url,
        datePublished: item.datePublished || '2026-12-13',
        dateModified: '2026-12-13',
        image: `${ORIGIN}/videos/statecraft-promo-poster.jpg`,
        author: { '@type': 'Organization', name: 'Statecraft', url: ORIGIN },
        publisher: {
          '@type': 'Organization',
          name: 'Statecraft',
          url: ORIGIN,
          logo: { '@type': 'ImageObject', url: `${ORIGIN}/favicon-192x192.png` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Articles', item: `${ORIGIN}/articles` },
          {
            '@type': 'ListItem',
            position: 3,
            name: item.title.replace(/\s*\|\s*Statecraft$/, ''),
            item: url,
          },
        ],
      },
    ],
  };
}

const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');

// Add rich semantic <noscript> summary to root index.html without changing React runtime DOM
const rootNoscript = `<noscript><main><h1>Statecraft — Visual Automata Studio</h1><p>Free, MIT open-source browser workbench for Automata Theory and Formal Languages at <a href="https://automatastudio.me/">automatastudio.me</a>. All simulation, validation, and conversion engines run 100% locally in pure TypeScript with zero installation.</p><h2>Supported Formal Models</h2><ul><li><strong>DFA, NFA &amp; ε-NFA</strong>: Visual state/transition editor, parallel active-state ε-closure tracing, batch string test runner, and live δ transition table.</li><li><strong>Structural Validator</strong>: Automatically detects missing DFA transitions, duplicate nondeterministic DFA edges, invalid ε-transitions, unreachable states, and dead/trap states.</li><li><strong>Conversions &amp; Step-by-Step Walkthroughs</strong>: Animated Thompson's RegEx construction, ε-NFA → NFA, Subset Construction (NFA → DFA) with live subset table, and Myhill–Nerode DFA Minimization with color-coded partition splits.</li><li><strong>Formal Language Operations &amp; Equivalence Checker</strong>: Exact L(A) = L(B) equivalence proofs returning the lexicographically shortest counterexample string, plus Complement, Reverse, Union, Intersection, Difference, Symmetric Difference, and GNFA State Elimination (DFA → RegEx).</li><li><strong>Pushdown Automata (PDA)</strong>: Live LIFO stack frame panel and bidirectional CFG ↔ PDA conversion.</li><li><strong>Mealy &amp; Moore Transducers</strong>: Live output ribbon and Mealy ↔ Moore conversions.</li><li><strong>Turing Machines (1–3 Tapes)</strong>: Unbounded sparse read/write tapes (L/R/S, blank ␣, wildcard *), exact configuration cycle detection, and infinite-loop step guard.</li><li><strong>Context-Free Grammars (CFG)</strong>: Rule editor, 5-stage Chomsky Normal Form (CNF) converter, clickable CYK triangular DP table, Earley parser with ambiguity multi-tree detection, and interactive d3-hierarchy SVG parse trees.</li><li><strong>Exports &amp; Sharing</strong>: 2× PNG, SVG, LaTeX/TikZ, Graphviz DOT, JSON, and compact LZ-String share URLs.</li></ul><nav><a href="/simulator">Open Studio</a> · <a href="/learn">Learn Automata Theory</a> · <a href="/articles">Articles &amp; Guides</a> · <a href="https://github.com/rcconstante/Automata-Tailwind">GitHub Source Code (MIT)</a> · <a href="/llms.txt">llms.txt</a> · <a href="https://buymeacoffee.com/rcconstante?l=en">Buy Me a Coffee</a></nav></main></noscript>`;
if (!baseHtml.includes('<noscript>')) {
  fs.writeFileSync(
    BASE_HTML_PATH,
    baseHtml.replace('<div id="root"></div>', `<div id="root"></div>\n    ${rootNoscript}`),
    'utf8'
  );
}

for (const item of ROUTES) {
  const canonical = `${ORIGIN}${item.route}`;
  const safeTitle = escapeHtml(item.title);
  const safeDesc = escapeHtml(item.description);
  const schemaObj = item.article ? buildArticleSchema(item) : item.schema;
  const schemaJson = JSON.stringify(schemaObj);

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${canonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${canonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${schemaJson}</script>`
  );
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root"></div>\n    <noscript><main>${item.noscriptHtml}</main></noscript>`
  );

  // Emit flat `.html` files (e.g. dist/simulator.html, dist/article/slug.html) so Netlify serves
  // HTTP 200 directly at `/simulator` with ZERO trailing-slash 301 redirect mismatch against canonical & sitemap!
  const relFile = `${item.route.replace(/^\//, '')}.html`;
  const outPath = path.join(DIST_DIR, relFile);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

console.log(`Generated ${ROUTES.length} flat static SEO route HTML files in dist/`);
