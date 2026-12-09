'use client';

import { cn } from '@/lib/helpers';
import styles from './StatusDot.module.scss';

export interface StatusDotProps {
  variant: 'new' | 'used';
  className?: string;
}

export function StatusDot({ variant, className }: StatusDotProps) {
  return (
    <span
      className={cn(
        styles['status-dot'],
        variant === 'new' ? styles['status-dot--new'] : styles['status-dot--used'],
        className,
      )}
      aria-hidden="true"
    />
  );
}
