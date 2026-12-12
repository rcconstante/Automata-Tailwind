import React from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

export interface AppIconProps {
  icon: IconSvgElement;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({
  icon,
  size = 18,
  strokeWidth = 1.8,
  className = '',
}) => {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      color="currentColor"
      className={`shrink-0 ${className}`}
    />
  );
};

export default AppIcon;
