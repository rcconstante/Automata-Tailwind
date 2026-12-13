import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield01Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';

export default function Privacy() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-3">
          <AppIcon icon={Shield01Icon} size={15} />
          <span>Legal</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
          Privacy Policy
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 pb-8 border-b border-slate-200 dark:border-slate-800">
          Effective Date: December 13, 2026
        </p>

        <div className="prose-article pt-8">
          <h2>1. Local-First by Design</h2>
          <p>
            Statecraft is built to run 100% locally inside your browser. We do not require user
            accounts, logins, email addresses, or cloud uploads to build, test, convert, or export
            automata.
          </p>

          <h2>2. Data Stored on Your Device</h2>
          <p>
            To preserve your work across page reloads, Statecraft uses your browser&rsquo;s built-in{' '}
            <code>localStorage</code> strictly for:
          </p>
          <ul>
            <li>
              <strong>Workspace machines</strong> (<code>statecraft-workspace-v1</code>): your open
              automata tabs, states, transitions, and default input tapes.
            </li>
            <li>
              <strong>Appearance preference</strong> (<code>statecraft-theme</code>): whether you
              prefer the light or dark canvas theme.
            </li>
            <li>
              <strong>Cookie preference &amp; studio settings</strong> (
              <code>statecraft-cookie-consent-v1</code>, <code>statecraft-sfx-enabled</code>): your
              cookie notice choice and optional synthesized sound-effects preference.
            </li>
          </ul>
          <p>
            This data never leaves your browser unless you explicitly click <strong>Share</strong>{' '}
            (which encodes the machine into a URL you choose to copy) or export a file to your
            computer. The landing page may also make a read-only request to the public GitHub API to
            display the repository&rsquo;s current star count.
          </p>

          <h2>3. No Behavioral Tracking or Third-Party Ads</h2>
          <p>
            Statecraft does not sell personal information, does not display third-party advertising,
            and does not embed invasive cross-site tracking cookies.
          </p>

          <h2>4. Hosting &amp; Font Delivery</h2>
          <p>
            Standard web hosting infrastructure may process basic technical request metadata (such as
            IP address and user-agent headers) to deliver static application files reliably. Typography
            assets may be loaded from Google Fonts subject to their standard privacy practices.
          </p>

          <h2>5. Deleting Your Data</h2>
          <p>
            You have complete control over your local data at any time. You can clear your canvas
            directly inside the Studio or clear site storage for Statecraft in your browser settings
            to remove all saved machines and preferences permanently.
          </p>

          <h2>6. Policy Updates</h2>
          <p>
            If Statecraft introduces optional cloud features in the future, this Privacy Policy will
            be updated clearly before any data is collected or transmitted.
          </p>

          <p className="pt-4 text-sm">
            Please also see our{' '}
            <Link to="/terms" className="text-teal-700 dark:text-teal-400 underline font-medium">
              Terms of Service
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
