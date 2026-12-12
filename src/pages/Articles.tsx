import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight02Icon,
  Clock01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';

export interface ArticlePost {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  category: 'Theory' | 'Guide' | 'Algorithms';
  tags: string[];
  exampleId?: string;
  content: string;
}

export const ARTICLES: ArticlePost[] = [
  {
    id: 'subset-construction-explained',
    title: 'How Subset Construction Turns Any NFA into a DFA',
    excerpt:
      'A clear geometric intuition for why nondeterministic finite automata add convenience without increasing expressive power.',
    date: 'October 2026',
    readTime: '4 min read',
    category: 'Algorithms',
    tags: ['NFA', 'DFA', 'Subset Construction'],
    exampleId: 'ends-with-01',
    content: `
      <h2>Why Nondeterminism Feels Like Magic</h2>
      <p>When designing a machine to recognize binary strings ending in <code>01</code>, a nondeterministic finite automaton (NFA) only needs three states. It simply loops on <code>0, 1</code> at <code>q0</code> and nondeterministically "guesses" when the final <code>01</code> begins.</p>
      <p>Yet every NFA recognizes the exact same class of regular languages as a deterministic finite automaton (DFA). The bridge between the two is <strong>subset construction</strong>.</p>

      <h2>Tracking Sets of Active States</h2>
      <p>Instead of guessing a single path, a DFA simulates all active NFA paths in parallel by letting each DFA state represent a <em>subset</em> of NFA states:</p>
      <ul>
        <li>Start from the ε-closure of the NFA's initial state: this set becomes <code>q0</code> in the DFA.</li>
        <li>For each symbol in the alphabet, compute the union of all reachable NFA states from the current subset, then apply ε-closure.</li>
        <li>Any subset containing at least one NFA accept state is marked as an accepting DFA state.</li>
      </ul>

      <h2>Try Converting Live</h2>
      <p>Open the <strong>Ends with "01"</strong> NFA inside Statecraft Studio and click <strong>Convert → NFA / ε-NFA → DFA</strong> in the bottom dock to see subset construction run live on your graph.</p>
    `,
  },
  {
    id: 'regular-expressions-to-minimal-dfa',
    title: 'From Regular Expressions to Minimal DFAs',
    excerpt:
      'Walk through the three-stage compiler pipeline: parsing expressions, Thompson’s ε-NFA construction, and partition refinement.',
    date: 'September 2026',
    readTime: '5 min read',
    category: 'Guide',
    tags: ['Regex', 'Thompson', 'Minimization'],
    exampleId: 'contains-aba',
    content: `
      <h2>The Classic Three-Stage Pipeline</h2>
      <p>Modern lexers and formal verification tools convert human-readable regular expressions into compact deterministic automata in three clean stages:</p>
      <ul>
        <li><strong>Stage 1 — Recursive-Descent Parsing:</strong> Turns an expression like <code>(a+b)*aba</code> into an abstract syntax tree respecting operator precedence (parentheses, quantifiers, concatenation, union).</li>
        <li><strong>Stage 2 — Thompson’s Construction:</strong> Maps each AST node to a small ε-NFA fragment with one entry state and one exit state.</li>
        <li><strong>Stage 3 — Determinize & Minimize:</strong> Applies subset construction to remove nondeterminism, then merges indistinguishable states using partition refinement.</li>
      </ul>

      <h2>Why Minimization Matters</h2>
      <p>By the Myhill–Nerode theorem, every regular language has a <em>unique</em> minimal DFA (up to state relabeling). Removing unreachable states and merging equivalent partitions produces diagrams that are dramatically easier to read and debug.</p>
    `,
  },
  {
    id: 'understanding-pushdown-automata',
    title: 'Beyond Regular Languages: Pushdown Automata & Stacks',
    excerpt:
      'Why finite automata fail on balanced delimiters like aⁿbⁿ, and how adding a single LIFO stack unlocks context-free languages.',
    date: 'August 2026',
    readTime: '4 min read',
    category: 'Theory',
    tags: ['PDA', 'Context-Free', 'Stack'],
    exampleId: 'pda-anbn',
    content: `
      <h2>The Memory Limit of Finite Automata</h2>
      <p>A finite automaton has a fixed number of states <code>k</code>. By the pigeonhole principle, any input longer than <code>k</code> must revisit some state—making it impossible to count unbounded nested structures such as balanced parentheses or <code>aⁿbⁿ</code>.</p>

      <h2>Adding a Pushdown Stack</h2>
      <p>A Pushdown Automaton (PDA) attaches a last-in, first-out stack to a finite state controller. Every transition carries a triple <code>input, pop → push</code>:</p>
      <ul>
        <li>Read <code>a</code>, pop <code>ε</code>, push <code>A</code>: records each incoming <code>a</code> on the stack.</li>
        <li>Read <code>b</code>, pop <code>A</code>, push <code>ε</code>: cancels one stored <code>A</code> for every matching <code>b</code>.</li>
        <li>Read <code>ε</code>, pop <code>$</code>, push <code>$</code>: confirms the stack is back to its bottom sentinel and transitions to an accept state.</li>
      </ul>

      <h2>Visualizing Stack Frames</h2>
      <p>Load the <strong>Balanced aⁿbⁿ</strong> example in Statecraft Studio to inspect the live stack panel as each symbol is read.</p>
    `,
  },
];

export default function Articles() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ArticlePost['category']>('All');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const filtered = ARTICLES.filter((a) => {
    const matchesQ =
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(query.toLowerCase()) ||
      a.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()));
    const matchesCat = category === 'All' || a.category === category;
    return matchesQ && matchesCat;
  });

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-14 lg:py-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            Field Notes
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-2 mb-3">
            Articles & Guides
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Short, visual essays on formal language algorithms, automata conversions, and compiler foundations.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <AppIcon icon={Search01Icon} size={16} />
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(['All', 'Theory', 'Guide', 'Algorithms'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {filtered.map((post) => (
            <Link
              key={post.id}
              to={`/article/${post.id}`}
              className="group flex flex-col justify-between p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-400 dark:hover:border-teal-600 hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3">
                  <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold">
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <AppIcon icon={Clock01Icon} size={12} />
                    {post.readTime}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors mb-2 leading-snug">
                  {post.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">{post.date}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                  <span>Read</span>
                  <AppIcon icon={ArrowRight02Icon} size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
