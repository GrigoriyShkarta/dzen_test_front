'use client';

import { forwardRef, useId, useImperativeHandle } from 'react';
import { cn } from '@/lib/helpers';
import { SelectMenu } from './SelectMenu';
import { useSelectDropdown } from './useSelectDropdown';
import type { SelectProps } from './interface';
import styles from './Select.module.scss';

export type { SelectOption, SelectProps } from './interface';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      options,
      error,
      id,
      selectSize = 'md',
      inline = false,
      wrapperClassName,
      labelClassName,
      selectClassName,
      className,
      value,
      defaultValue,
      disabled,
      onChange,
      onBlur,
      ...rest
    },
    forwardedRef,
  ) {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const listboxId = `${selectId}-listbox`;

    const {
      containerRef,
      triggerRef,
      nativeSelectRef,
      isOpen,
      openUpward,
      highlightedIndex,
      currentValue,
      selectedOption,
      setIsOpen,
      setHighlightedIndex,
      openMenu,
      commitSelection,
      handleNativeChange,
      handleTriggerKeyDown,
    } = useSelectDropdown({
      options,
      value,
      defaultValue,
      disabled,
      onChange,
    });

    useImperativeHandle(
      forwardedRef,
      () => nativeSelectRef.current as HTMLSelectElement,
      [nativeSelectRef],
    );

    const resolvedLabelClass =
      labelClassName ??
      (inline ? styles['select-field__inline-label'] : 'form-label fw-semibold');

    return (
      <div className={wrapperClassName} ref={containerRef}>
        {label && (
          <label htmlFor={selectId} className={resolvedLabelClass}>
            {label}
          </label>
        )}

        <div
          className={cn(
            styles['select-field__control'],
            selectClassName,
            className,
          )}
        >
          <select
            ref={nativeSelectRef}
            id={selectId}
            tabIndex={-1}
            className={styles['select-field__native']}
            value={value}
            defaultValue={defaultValue}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            onChange={handleNativeChange}
            onBlur={onBlur}
            {...rest}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            ref={triggerRef}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-label={
              label
                ? `${label} ${selectedOption?.label ?? ''}`.trim()
                : selectedOption?.label
            }
            className={cn(
              styles['select-field__trigger'],
              selectSize === 'sm' && styles['select-field__trigger--sm'],
              isOpen && styles['select-field__trigger--open'],
              error && styles['select-field__trigger--invalid'],
            )}
            onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
            onKeyDown={handleTriggerKeyDown}
          >
            <span className={styles['select-field__value']}>
              {selectedOption?.label ?? ''}
            </span>
            <span
              className={cn(
                styles['select-field__chevron'],
                isOpen && styles['select-field__chevron--open'],
              )}
              aria-hidden="true"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path
                  d="M4 6l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          {isOpen && (
            <SelectMenu
              id={listboxId}
              label={label}
              options={options}
              currentValue={currentValue}
              highlightedIndex={highlightedIndex}
              openUpward={openUpward}
              onHighlight={setHighlightedIndex}
              onSelect={commitSelection}
            />
          )}
        </div>

        {error && (
          <div className={cn('invalid-feedback', styles['select-field__error'])}>
            {error}
          </div>
        )}
      </div>
    );
  },
);
