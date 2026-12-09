'use client';

import { forwardRef, useId } from 'react';
import { cn } from '@/lib/helpers';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  wrapperClassName?: string;
  inputClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    id,
    wrapperClassName,
    inputClassName,
    className,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  if (!label && !error && !wrapperClassName) {
    return (
      <input
        ref={ref}
        id={id}
        className={cn(inputClassName ?? 'form-control', className)}
        {...rest}
      />
    );
  }

  const controlClassName = cn(
    inputClassName ?? 'form-control',
    error && 'is-invalid',
    className,
  );

  return (
    <div className={wrapperClassName}>
      {label && (
        <label htmlFor={inputId} className="form-label fw-semibold">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={controlClassName}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
});
