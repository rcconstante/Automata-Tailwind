import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown01Icon,
  ArrowRight02Icon,
  BookOpen01Icon,
  CodeIcon,
  Layers01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';

interface ModuleItem {
  id: string;
  tag: string;
  title: string;
  summary: string;
  exampleId?: string;
  points: { heading: string; detail: string }[];
  formalTuple?: string;
}

const MODULES: ModuleItem[] = [
  {
    id: 'automata-basics',
    tag: 'MODULE 01',
    title: 'Foundations of Automata Theory',
    summary:
      'Automata theory studies abstract computing machines and the formal languages they recognize—forming the theoretical bedrock of compilers, regex engines, and protocol verification.',
    points: [
      {
        heading: 'Alphabet (Σ) & Strings',
        detail: 'An alphabet Σ is a finite, non-empty set of symbols such as {0, 1} or {a, b}. A string is a finite sequence of symbols from Σ, with ε denoting the empty string.',
      },
      {
        heading: 'Formal Languages',
        detail: 'A language L over Σ is any subset of Σ*. Automata decide membership: given w ∈ Σ*, does w belong to L?',
      },
      {
        heading: 'Chomsky Hierarchy',
        detail: 'Regular languages are recognized by finite automata (DFA/NFA), while context-free languages require stack memory via Pushdown Automata (PDA).',
      },
    ],
  },
  {
    id: 'dfa-nfa',
    tag: 'MODULE 02',
    title: 'Finite Automata: DFA, NFA & ε-NFA',
    summary:
      'Finite state machines process input symbols sequentially using a fixed number of states and no auxiliary memory.',
    exampleId: 'even-0s-1s',
    formalTuple: 'M = (Q, Σ, δ, q₀, F)',
    points: [
      {
        heading: 'Deterministic Finite Automaton (DFA)',
        detail: 'From each state q and input symbol a, δ(q, a) leads to at most one next state. Execution follows a single deterministic path.',
      },
      {
        heading: 'Nondeterministic Finite Automaton (NFA)',
        detail: 'A state may branch to multiple states on the same symbol. A string is accepted if at least one computational branch finishes in an accepting state.',
      },
      {
        heading: 'ε-NFA & Equivalence',
        detail: 'Allows spontaneous ε-transitions without reading input. Via ε-closure and subset construction, every ε-NFA and NFA can be converted into an equivalent minimized DFA.',
      },
    ],
  },
  {
    id: 'regex',
    tag: 'MODULE 03',
    title: 'Regular Expressions & Thompson Construction',
    summary:
      'Regular expressions provide an algebraic notation for describing regular languages, directly equivalent in expressive power to finite automata.',
    exampleId: 'contains-aba',
    points: [
      {
        heading: 'Core Operators',
        detail: 'Union (a + b or a | b), concatenation (ab), Kleene star (a* for zero or more repetitions), and optional (a?).',
      },
      {
        heading: 'Compiling to Automata',
        detail: 'Thompson’s construction translates each operator into a small ε-NFA fragment, which can then be determinized via subset construction and minimized via partition refinement.',
      },
      {
        heading: 'Try It Live',
        detail: 'In Statecraft Studio, open the Regex tool in the bottom dock to compile expressions like (a+b)*aba directly into an editable graph.',
      },
    ],
  },
  {
    id: 'pda',
    tag: 'MODULE 04',
    title: 'Pushdown Automata (PDA)',
    summary:
      'Pushdown automata augment a finite control with an unbounded LIFO stack, enabling recognition of nested and balanced context-free languages.',
    exampleId: 'pda-anbn',
    formalTuple: 'P = (Q, Σ, Γ, δ, q₀, $, F)',
    points: [
      {
        heading: 'Transition Notation: a, pop → push',
        detail: 'Each transition reads an input symbol (or ε), checks and pops the top stack symbol (or ε), and pushes zero or more symbols onto the stack.',
      },
      {
        heading: 'Recognizing { aⁿbⁿ | n ≥ 1 }',
        detail: 'No finite automaton can count arbitrarily many a’s. A PDA pushes a marker A for each a read, then pops one A for each b read, accepting when the bottom marker $ is reached.',
      },
      {
        heading: 'Live Stack Tracing',
        detail: 'When working in PDA mode in Statecraft Studio, a live stack frame panel automatically tracks pushes and pops at every step.',
      },
    ],
  },
];

export default function Learn() {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'automata-basics': true,
    'dfa-nfa': true,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const toggle = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-14 lg:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-3">
            <AppIcon icon={BookOpen01Icon} size={15} />
            <span>Study Curriculum</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Learning Modules
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Concise reference modules covering formal languages, finite state machines, regular
            expressions, and pushdown automata—each paired with an interactive machine in Studio.
          </p>
        </div>

        <div className="space-y-4">
          {MODULES.map((mod) => {
            const isOpen = !!openIds[mod.id];
            return (
              <div
                key={mod.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden transition-shadow"
              >
                <button
                  type="button"
                  onClick={() => toggle(mod.id)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div>
                    <span className="font-mono text-[11px] font-semibold tracking-widest text-teal-700 dark:text-teal-400">
                      {mod.tag}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {mod.title}
                    </h2>
                  </div>
                  <span
                    className={`p-1.5 rounded-lg text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-teal-600 dark:text-teal-400' : ''
                    }`}
                  >
                    <AppIcon icon={ArrowDown01Icon} size={18} />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-5">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mod.summary}
                    </p>

                    {mod.formalTuple && (
                      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 font-mono text-xs text-slate-800 dark:text-slate-200">
                        <AppIcon icon={CodeIcon} size={14} className="text-teal-600 dark:text-teal-400" />
                        <span>Formal definition: {mod.formalTuple}</span>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-3 gap-3.5">
                      {mod.points.map((pt) => (
                        <div
                          key={pt.heading}
                          className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/40 border border-slate-200/70 dark:border-slate-800"
                        >
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                            {pt.heading}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {pt.detail}
                          </p>
                        </div>
                      ))}
                    </div>

                    {mod.exampleId && (
                      <div className="pt-1">
                        <Link
                          to={`/simulator?example=${mod.exampleId}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                        >
                          <AppIcon icon={Layers01Icon} size={14} />
                          <span>Open companion machine in Studio</span>
                          <AppIcon icon={ArrowRight02Icon} size={13} />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
