import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { File01Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';

export default function Terms() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-3">
          <AppIcon icon={File01Icon} size={15} />
          <span>Legal</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
          Terms of Service
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 pb-8 border-b border-slate-200 dark:border-slate-800">
          Effective Date: December 13, 2026
        </p>

        <div className="prose-article pt-8">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using Statecraft (&ldquo;the Service&rdquo;), including the visual
            automata simulator, regular expression compiler, learning modules, and exported assets,
            you agree to be bound by these Terms of Service. If you do not agree, please discontinue
            use of the Service.
          </p>

          <h2>2. Description of the Service</h2>
          <p>
            Statecraft (<a href="https://automatastudio.me" className="text-teal-700 underline">automatastudio.me</a>) is a free, MIT-licensed open-source educational and
            engineering workbench for creating, simulating, converting, and exporting finite automata
            (DFA, NFA, ε-NFA), pushdown automata (PDA), Mealy &amp; Moore transducers, single- and
            multi-tape Turing Machines (TM), regular expressions, and Context-Free Grammars (CFG,
            CNF, CYK, Earley, and parse trees). Core simulation and compilation run directly in your
            local browser environment.
          </p>

          <h2>3. User Content, Open Source &amp; Ownership</h2>
          <p>
            You retain full ownership of all automata diagrams, grammars, test suites, JSON files,
            LaTeX/TikZ code, Graphviz DOT files, SVG graphics, and PNG exports you create using
            Statecraft. Statecraft&rsquo;s source code is released under the{' '}
            <a
              href="https://github.com/rcconstante/Automata-Tailwind/blob/main/LICENSE"
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-700 underline"
            >
              MIT License
            </a>
            . Because machines are stored locally in your browser or exported to your device, you
            are solely responsible for backing up important work.
          </p>

          <h2>4. Permitted Use</h2>
          <p>You may use Statecraft freely for personal study, classroom instruction, academic assignments, research, and commercial prototyping, provided you do not:</p>
          <ul>
            <li>Attempt to disrupt, overload, or interfere with the hosting infrastructure of the Service.</li>
            <li>Misrepresent Statecraft&rsquo;s branding or present modified copies as the official Service without permission.</li>
            <li>Use the Service in violation of any applicable local, national, or international law.</li>
          </ul>

          <h2>5. Educational &amp; Verification Disclaimer</h2>
          <p>
            The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis
            without warranties of any kind, express or implied. While Statecraft implements standard
            formal-language algorithms (Thompson&rsquo;s construction, ε-closure, subset
            construction, Myhill–Nerode partition refinement, GNFA state elimination, Mealy/Moore
            state splitting, bounded PDA search, Turing Machine cycle &amp; step guards, 5-stage CNF,
            CYK, and Earley parsing), we do not guarantee mathematical completeness for unbounded or
            pathological inputs. Always independently verify critical formal proofs or graded
            coursework.
          </p>

          <h2>6. Limitation of Liability</h2>
          <p>
            To the fullest extent permitted by law, Statecraft and its contributors shall not be
            liable for any indirect, incidental, special, consequential, or data-loss damages arising
            from your use of, or inability to use, the Service.
          </p>

          <h2>7. Modifications</h2>
          <p>
            We may update these Terms of Service from time to time as features evolve. Continued use
            of Statecraft after changes are published constitutes acceptance of the revised terms.
          </p>

          <p className="pt-4 text-sm">
            Also review our{' '}
            <Link to="/privacy" className="text-teal-700 dark:text-teal-400 underline font-medium">
              Privacy Policy
            </Link>{' '}
            to learn how Statecraft handles browser storage and data privacy.
          </p>
        </div>
      </div>
    </div>
  );
}
