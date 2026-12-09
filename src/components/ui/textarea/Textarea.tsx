'use client';

import { forwardRef, useId } from 'react';
import { cn } from '@/lib/helpers';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, error, id, wrapperClassName, className, ...rest },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;

    const controlClassName = cn('form-control', error && 'is-invalid', className);

    return (
      <div className={wrapperClassName}>
        {label && (
          <label htmlFor={textareaId} className="form-label fw-semibold">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={controlClassName}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        {error && <div className="invalid-feedback">{error}</div>}
      </div>
    );
  },
);
