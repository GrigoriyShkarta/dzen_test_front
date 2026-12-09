'use client';

import { cn } from '@/lib/helpers';
import styles from './Button.module.scss';

export type ButtonVariant =
  | 'primary'
  | 'danger'
  | 'outline-danger'
  | 'cancel'
  | 'pill-danger'
  | 'pill-success'
  | 'icon'
  | 'circle-add'
  | 'link-action';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn btn-success btn-sm',
  danger: 'btn btn-danger btn-sm',
  'outline-danger': 'btn btn-outline-danger btn-sm flex-shrink-0',
  cancel: styles['btn-cancel'],
  'pill-danger': styles['btn-pill'],
  'pill-success': cn(styles['btn-pill'], 'text-success'),
  icon: styles['btn-icon'],
  'circle-add': styles['btn-circle-add'],
  'link-action': styles['btn-link-action'],
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  isLoading = false,
  loadingText,
  leftIcon,
  type = 'button',
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const combinedClassName = cn(VARIANT_CLASSES[variant], className);

  return (
    <button
      type={type}
      className={combinedClassName}
      disabled={disabled || isLoading}
      {...rest}
    >
      {isLoading ? (
        <>
          <span
            className="spinner-border spinner-border-sm"
            aria-hidden="true"
          />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        <>
          {leftIcon}
          {children}
        </>
      )}
    </button>
  );
}
