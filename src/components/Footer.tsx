import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D121C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo size={26} />
            </Link>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
              A fast, local-first visual workbench for designing, converting, and stepping through
              finite automata, pushdown automata, and regular expressions.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Workspace
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/simulator" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Automata Studio
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Learning Modules
                </Link>
              </li>
              <li>
                <Link to="/articles" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Articles &amp; Guides
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Pricing ($10 Pro)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Examples
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/simulator?example=even-0s-1s" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Even 0s & 1s (DFA)
                </Link>
              </li>
              <li>
                <Link to="/simulator?example=ends-with-01" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Ends with 01 (NFA)
                </Link>
              </li>
              <li>
                <Link to="/simulator?example=pda-anbn" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Balanced aⁿbⁿ (PDA)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/terms" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>&copy; {year} Statecraft. All rights reserved.</p>
          <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            Runs 100% locally in your browser · No account required
          </p>
        </div>
      </div>
    </footer>
  );
}
