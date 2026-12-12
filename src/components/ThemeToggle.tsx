import React from 'react';
import { Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import { useTheme } from '../contexts/ThemeContext';
import { AppIcon } from './AppIcon';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <AppIcon icon={theme === 'dark' ? Sun03Icon : Moon02Icon} size={18} />
    </button>
  );
}
