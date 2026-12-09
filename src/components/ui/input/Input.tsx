'use client';

import { forwardRef, useId, useState } from 'react';
import { EyeIcon, EyeOffIcon } from '@/components/ui/icons/Icons';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './Input.module.scss';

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
    type,
    disabled,
    wrapperClassName,
    inputClassName,
    className,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const { t } = useI18n();
  const isPasswordField = type === 'password';
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const resolvedType =
    isPasswordField && isPasswordVisible ? 'text' : type;

  if (!label && !error && !wrapperClassName && !isPasswordField) {
    return (
      <input
        ref={ref}
        id={id}
        type={resolvedType}
        disabled={disabled}
        className={cn(inputClassName ?? 'form-control', className)}
        {...rest}
      />
    );
  }

  const controlClassName = cn(
    inputClassName ?? 'form-control',
    isPasswordField && styles['input-password__control'],
    error && 'is-invalid',
    className,
  );

  const inputElement = (
    <input
      ref={ref}
      id={inputId}
      type={resolvedType}
      disabled={disabled}
      className={controlClassName}
      aria-invalid={error ? true : undefined}
      {...rest}
    />
  );

  return (
    <div className={wrapperClassName}>
      {label && (
        <label htmlFor={inputId} className="form-label fw-semibold">
          {label}
        </label>
      )}
      {isPasswordField ? (
        <div className={styles['input-password']}>
          {inputElement}
          <button
            type="button"
            className={styles['input-password__toggle']}
            aria-label={
              isPasswordVisible ? t.auth.hidePassword : t.auth.showPassword
            }
            aria-pressed={isPasswordVisible}
            disabled={disabled}
            onClick={() => setIsPasswordVisible((prev) => !prev)}
          >
            {isPasswordVisible ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
          </button>
        </div>
      ) : (
        inputElement
      )}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
});
