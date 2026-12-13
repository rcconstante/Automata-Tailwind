import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cancel01Icon, Menu01Icon } from '@hugeicons/core-free-icons';
import { BrandLogo } from './BrandLogo';
import { AppIcon } from './AppIcon';
import { useAccount } from '../contexts/AccountContext';

const NAV_LINKS = [
  { name: 'Simulator', path: '/simulator' },
  { name: 'Learn', path: '/learn' },
  { name: 'Articles', path: '/articles' },
  { name: 'Pricing', path: '/#pricing' },
];

export default function Header() {
  const location = useLocation();
  const { account, openAuthModal } = useAccount();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      {/* 3-column grid guarantees mathematically centered navigation regardless of logo/CTA width */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="justify-self-start flex items-center">
          <Link to="/" className="hover:opacity-85 transition-opacity inline-flex items-center">
            <BrandLogo height={28} />
          </Link>
        </div>

        <nav className="hidden md:flex items-center justify-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active =
              link.path === '/#pricing'
                ? location.pathname === '/' && location.hash === '#pricing'
                : location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? 'text-teal-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center justify-self-end gap-2.5">
          {account ? (
            <button
              type="button"
              onClick={() => openAuthModal('upgrade')}
              className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors"
            >
              {account.name}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors"
            >
              Sign up
            </button>
          )}
          <Link
            to="/simulator"
            className="px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
          >
            Open Studio
          </Link>
        </div>

        <div className="flex md:hidden items-center">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="p-2 rounded-full text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Toggle menu"
          >
            <AppIcon icon={mobileOpen ? Cancel01Icon : Menu01Icon} size={20} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`block px-3 py-2 rounded-xl text-sm font-medium ${
                location.pathname === link.path
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-2 flex gap-2">
            {account ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('upgrade');
                }}
                className="flex-1 text-center px-4 py-2.5 rounded-full border border-slate-200 bg-white text-slate-900 text-sm font-semibold"
              >
                {account.name}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('signup');
                }}
                className="flex-1 text-center px-4 py-2.5 rounded-full border border-slate-200 bg-white text-slate-900 text-sm font-semibold"
              >
                Sign up
              </button>
            )}
            <Link
              to="/simulator"
              className="flex-1 text-center px-4 py-2.5 rounded-full bg-slate-950 text-white text-sm font-semibold"
            >
              Open Studio
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
