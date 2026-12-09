'use client';

import { cn } from '@/lib/helpers';
import styles from './Select.module.scss';
import type { SelectOption } from './interface';

interface SelectMenuProps {
  id: string;
  label?: string;
  options: readonly SelectOption[];
  currentValue: string;
  highlightedIndex: number;
  openUpward: boolean;
  onHighlight: (index: number) => void;
  onSelect: (value: string) => void;
}

export function SelectMenu({
  id,
  label,
  options,
  currentValue,
  highlightedIndex,
  openUpward,
  onHighlight,
  onSelect,
}: SelectMenuProps) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label={label}
      className={cn(
        styles['select-field__menu'],
        openUpward && styles['select-field__menu--upward'],
      )}
    >
      {options.map((option, index) => {
        const isSelected = option.value === currentValue;
        const isHighlighted = index === highlightedIndex;

        return (
          <li
            key={option.value}
            role="option"
            aria-selected={isSelected}
            className={cn(
              styles['select-field__option'],
              isSelected && styles['select-field__option--selected'],
              isHighlighted && styles['select-field__option--highlighted'],
            )}
            onMouseEnter={() => onHighlight(index)}
            onMouseDown={(event) => {
              event.preventDefault();
              onSelect(option.value);
            }}
          >
            <span className={styles['select-field__option-label']}>
              {option.label}
            </span>
            {isSelected && (
              <span className={styles['select-field__check']} aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3.5 8.5l3 3 6-6.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
