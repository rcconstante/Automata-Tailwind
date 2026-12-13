import React from 'react';
import { useNavigate } from 'react-router-dom';
import MeadowRiseFooter, { type MeadowPaletteOverrides } from './ui/meadow-rise-footer';
import { BrandLogo } from './BrandLogo';
import { BUY_ME_A_COFFEE_URL, GITHUB_REPO_URL } from './StoreBadges';
import { useAccount } from '@/contexts/AccountContext';

const STATECRAFT_FOOTER_PALETTE: MeadowPaletteOverrides = {
  sky: ['#ffffff', '#e6f4f1'],
  haze: '#d8eee9',
  glow: '#f0fdfa',
  hills: [
    ['#b8d8d2', '#9fc4bd'],
    ['#8cc2b8', '#6da99e'],
    ['#5ca89c', '#3e8c81'],
    ['#2f857a', '#1d6960'],
    ['#18615b', '#0f4844'],
    ['#113c3d', '#0b2226'],
  ],
  ground: '#0b181c',
  ink: '#020617',
  sub: '#475569',
  pill: '#020617',
  pillInk: '#ffffff',
  text: '#f1f5f9',
  muted: '#94a3b8',
  line: 'rgba(241, 245, 249, 0.14)',
};

export default function Footer() {
  const navigate = useNavigate();
  const { openAuthModal } = useAccount();

  const spaNav = (path: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <MeadowRiseFooter
      name="Statecraft"
      brandHref="/"
      onBrandClick={spaNav('/')}
      hideBrandName
      logo={<BrandLogo variant="lockup" height={28} inverted />}
      heading={'Build your *next machine*\nin Statecraft.'}
      subheading="Design, convert, and trace formal automata right in your browser."
      cta={{ label: 'Open Studio', href: '/simulator', onClick: spaNav('/simulator') }}
      tagline="Visual automata workbench for DFA, NFA, ε-NFA, PDA, Mealy, Moore, TM & CFG."
      newsletter={false}
      socials={[]}
      preset="meadow"
      palette={STATECRAFT_FOOTER_PALETTE}
      fontFamily='"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      serifFamily='"Instrument Serif", Georgia, serif'
      columns={[
        {
          title: 'Product',
          links: [
            { label: 'Studio', href: '/simulator', onClick: spaNav('/simulator') },
            { label: 'Learn', href: '/learn', onClick: spaNav('/learn') },
            { label: 'Articles', href: '/articles', onClick: spaNav('/articles') },
            { label: 'Pricing', href: '/#pricing', onClick: spaNav('/#pricing') },
          ],
        },
        {
          title: 'Examples',
          links: [
            {
              label: 'Even 0s & 1s (DFA)',
              href: '/simulator?example=even-0s-1s',
              onClick: spaNav('/simulator?example=even-0s-1s'),
            },
            {
              label: 'Ends with 01 (NFA)',
              href: '/simulator?example=ends-with-01',
              onClick: spaNav('/simulator?example=ends-with-01'),
            },
            {
              label: 'Balanced aⁿbⁿ (PDA)',
              href: '/simulator?example=pda-anbn',
              onClick: spaNav('/simulator?example=pda-anbn'),
            },
            {
              label: '2-Tape Palindrome (TM)',
              href: '/simulator?example=tm-2tape-palindrome',
              onClick: spaNav('/simulator?example=tm-2tape-palindrome'),
            },
          ],
        },
        {
          title: 'Community',
          links: [
            {
              label: 'GitHub Repository',
              href: GITHUB_REPO_URL,
            },
            {
              label: 'Buy Me a Coffee',
              href: BUY_ME_A_COFFEE_URL,
            },
            {
              label: 'Sign in',
              href: '#sign-in',
              onClick: (e) => {
                e.preventDefault();
                openAuthModal('signin');
              },
            },
          ],
        },
      ]}
      legal={[
        { label: 'Privacy Policy', href: '/privacy', onClick: spaNav('/privacy') },
        { label: 'Terms of Service', href: '/terms', onClick: spaNav('/terms') },
      ]}
      height="860px"
      heroHeight="clamp(400px, 56svh, 560px)"
    />
  );
}
