import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cancel01Icon, CookieIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';

const COOKIE_CONSENT_KEY = 'statecraft-cookie-consent-v1';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [suppressForPreview] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1'
  );

  useEffect(() => {
    if (suppressForPreview) return;
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        const timer = setTimeout(() => setVisible(true), 350);
        return () => clearTimeout(timer);
      }
    } catch {
      setVisible(true);
    }
  }, [suppressForPreview]);

  const saveChoice = (choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-[0_-8px_30px_rgba(15,23,42,0.08)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <AppIcon icon={CookieIcon} size={17} />
          </div>
          <p className="leading-relaxed">
            Statecraft uses essential cookies &amp; local browser storage to save your automata
            workspaces, theme preference, and web account session. No third-party ad tracking.{' '}
            <Link
              to="/privacy"
              className="font-semibold text-teal-700 dark:text-teal-400 underline hover:opacity-80"
            >
              Privacy Policy
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => saveChoice('essential')}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => saveChoice('accepted')}
            className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold transition-colors"
          >
            Accept Cookies
          </button>
          <button
            type="button"
            onClick={() => saveChoice('essential')}
            aria-label="Dismiss cookie banner"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <AppIcon icon={Cancel01Icon} size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
