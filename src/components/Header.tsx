import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cancel01Icon, Menu01Icon } from '@hugeicons/core-free-icons';
import { BrandLogo } from './BrandLogo';
import { AppIcon } from './AppIcon';
import ThemeToggle from './ThemeToggle';
import { useAccount } from '../contexts/AccountContext';

const NAV_LINKS = [
  { name: 'Simulator', path: '/simulator' },
  { name: 'Learn', path: '/learn' },
  { name: 'Articles', path: '/articles' },
  { name: 'Pricing', path: '/pricing' },
];

export default function Header() {
  const location = useLocation();
  const { account, openAuthModal } = useAccount();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="hover:opacity-85 transition-opacity">
          <BrandLogo height={28} />
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          {account ? (
            <button
              type="button"
              onClick={() => openAuthModal('upgrade')}
              className="px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {account.name}
            </button>
          ) : (
            <Link
              to="/sign-in?mode=signup"
              className="px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Sign up
            </Link>
          )}
          <Link
            to="/simulator"
            className="px-4 py-2 rounded-full bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-sm font-medium transition-colors"
          >
            Open Studio
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-1.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle menu"
          >
            <AppIcon icon={mobileOpen ? Cancel01Icon : Menu01Icon} size={20} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                location.pathname === link.path
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-2 flex gap-2">
            <Link
              to="/sign-in?mode=signup"
              className="flex-1 text-center px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium"
            >
              Sign up
            </Link>
            <Link
              to="/simulator"
              className="flex-1 text-center px-4 py-2.5 rounded-full bg-slate-900 dark:bg-teal-600 text-white text-sm font-medium"
            >
              Open Studio
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
