import React from 'react';
import MeadowRiseFooter from './ui/meadow-rise-footer';
import { BrandLogo } from './BrandLogo';

export default function Footer() {
  return (
    <MeadowRiseFooter
      name="Statecraft"
      brandHref="/"
      logo={<BrandLogo variant="icon" height={28} inverted />}
      heading={"Build your *next machine*\nin Statecraft."}
      subheading="Design, convert, and trace formal automata right in your browser."
      cta={{ label: "Open Studio", href: "/simulator" }}
      tagline="Visual automata workbench for DFA, NFA, ε-NFA, and PDA."
      newsletter={false}
      socials={[]}
      columns={[
        {
          title: "Product",
          links: [
            { label: "Studio", href: "/simulator" },
            { label: "Learn", href: "/learn" },
            { label: "Articles", href: "/articles" },
            { label: "Pricing", href: "/pricing" },
          ],
        },
        {
          title: "Examples",
          links: [
            { label: "Even 0s & 1s (DFA)", href: "/simulator?example=even-0s-1s" },
            { label: "Ends with 01 (NFA)", href: "/simulator?example=ends-with-01" },
            { label: "Balanced aⁿbⁿ (PDA)", href: "/simulator?example=pda-anbn" },
          ],
        },
        {
          title: "Account",
          links: [
            { label: "Sign in", href: "/sign-in" },
            { label: "Sign up", href: "/sign-in?mode=signup" },
            { label: "Pro on App Store", href: "/pricing" },
          ],
        },
      ]}
      legal={[
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
      ]}
      height="860px"
      heroHeight="clamp(400px, 56svh, 560px)"
    />
  );
}
