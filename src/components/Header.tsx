import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight02Icon,
  Cancel01Icon,
  Menu01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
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
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-[#FAFAF9]/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="hover:opacity-85 transition-opacity">
          <BrandLogo size={28} />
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

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => openAuthModal(account ? 'upgrade' : 'signin')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <AppIcon icon={UserCircleIcon} size={17} />
            <span>{account ? account.name : 'Account'}</span>
          </button>
          <Link
            to="/simulator"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-sm font-medium transition-colors shadow-sm"
          >
            <span>Open Studio</span>
            <AppIcon icon={ArrowRight02Icon} size={15} />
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
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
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
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openAuthModal(account ? 'upgrade' : 'signup');
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {account ? `Account (${account.name})` : 'Sign in / Create Account'}
          </button>
          <Link
            to="/simulator"
            className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white text-sm font-medium"
          >
            <span>Open Studio</span>
            <AppIcon icon={ArrowRight02Icon} size={15} />
          </Link>
        </div>
      )}
    </header>
  );
}
