import React from 'react';

interface BrandLogoProps {
  /** Height of the brand logo image in px */
  height?: number;
  /** 'lockup' renders the unified Logo + Wordmark PNG; 'icon' renders just the emblem PNG */
  variant?: 'lockup' | 'icon';
  /** Force the light-on-dark logo image (e.g., dark footer) */
  inverted?: boolean;
  className?: string;
}

/**
 * Renders Statecraft's generated brand image asset (unified Logo + Text lockup PNG).
 * Automatically adapts between light and dark canvas themes with zero hardcoded SVG text.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  height = 30,
  variant = 'lockup',
  inverted = false,
  className = '',
}) => {
  const isIcon = variant === 'icon';
  const lightSrc = isIcon ? '/brand-icon-light.png' : '/brand-logo-light.png';
  const darkSrc = isIcon ? '/brand-icon-dark.png' : '/brand-logo-dark.png';
  const width = isIcon ? height : Math.round((height * 491) / 128);

  if (inverted) {
    return (
      <img
        src={darkSrc}
        alt="Statecraft"
        width={width}
        height={height}
        decoding="async"
        style={{ height, width: 'auto' }}
        className={`block shrink-0 select-none object-contain ${className}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 select-none ${className}`}>
      <img
        src={lightSrc}
        alt="Statecraft"
        width={width}
        height={height}
        decoding="async"
        style={{ height, width: 'auto' }}
        className="block dark:hidden object-contain"
      />
      <img
        src={darkSrc}
        alt="Statecraft"
        width={width}
        height={height}
        decoding="async"
        style={{ height, width: 'auto' }}
        className="hidden dark:block object-contain"
      />
    </span>
  );
};

export default BrandLogo;
