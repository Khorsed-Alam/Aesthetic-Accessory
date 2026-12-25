import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SectionWrapperProps extends HTMLAttributes<HTMLElement> {
  surface?: 'default' | 'bright' | 'tinted' | 'blush';
  spacing?: 'sm' | 'lg' | 'none';
  bordered?: boolean;
}

const surfaceClasses = {
  default: 'bg-surface',
  bright: 'bg-surface-bright',
  tinted: 'bg-surface-container-low',
  blush: 'bg-primary-container',
};

const spacingClasses = {
  none: '',
  sm: 'py-section-sm',
  lg: 'py-section-sm lg:py-section-lg',
};

export function SectionWrapper({
  surface = 'default',
  spacing = 'lg',
  bordered = false,
  className,
  ...props
}: SectionWrapperProps) {
  return (
    <section
      className={cn(
        surfaceClasses[surface],
        spacingClasses[spacing],
        bordered && 'border-y border-outline-variant',
        className
      )}
      {...props}
    />
  );
}
