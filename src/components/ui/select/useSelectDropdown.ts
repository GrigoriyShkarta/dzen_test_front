'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { SelectOption } from './Select';

interface UseSelectDropdownParams {
  options: readonly SelectOption[];
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  disabled?: boolean;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}

export function useSelectDropdown({
  options,
  value,
  defaultValue,
  disabled,
  onChange,
}: UseSelectDropdownParams) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const nativeSelectRef = useRef<HTMLSelectElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [internalValue, setInternalValue] = useState<string>(() => {
    if (value !== undefined) return String(value);
    if (defaultValue !== undefined) return String(defaultValue);
    return options[0]?.value ?? '';
  });

  const currentValue = value !== undefined ? String(value) : internalValue;

  const selectedIndex = useMemo(() => {
    const idx = options.findIndex((option) => option.value === currentValue);
    return idx >= 0 ? idx : 0;
  }, [options, currentValue]);

  const selectedOption = options[selectedIndex] ?? options[0];

  // Sync initial/reset value for uncontrolled usage (e.g. react-hook-form)
  useEffect(() => {
    if (value !== undefined) return;
    const selectEl = nativeSelectRef.current;
    if (selectEl && selectEl.value !== internalValue) {
      setInternalValue(selectEl.value);
    }
  }, [value, options, internalValue]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    if (triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 220 && rect.top > 220);
    }
    setHighlightedIndex(selectedIndex);
    setIsOpen(true);
  };

  const commitSelection = (nextValue: string) => {
    setIsOpen(false);
    triggerRef.current?.focus();

    const selectEl = nativeSelectRef.current;
    if (!selectEl) return;

    if (selectEl.value !== nextValue) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        HTMLSelectElement.prototype,
        'value',
      )?.set;
      nativeSetter?.call(selectEl, nextValue);
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const handleNativeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setInternalValue(event.target.value);
    onChange?.(event);
  };

  const handleTriggerKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (disabled) return;

    switch (event.key) {
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (isOpen) {
          const option = options[highlightedIndex];
          if (option) commitSelection(option.value);
        } else {
          openMenu();
        }
        break;
      }
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          setHighlightedIndex((prev) =>
            prev + 1 < options.length ? prev + 1 : 0,
          );
        }
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          setHighlightedIndex((prev) =>
            prev - 1 >= 0 ? prev - 1 : options.length - 1,
          );
        }
        break;
      }
      case 'Home': {
        if (isOpen) {
          event.preventDefault();
          setHighlightedIndex(0);
        }
        break;
      }
      case 'End': {
        if (isOpen) {
          event.preventDefault();
          setHighlightedIndex(Math.max(0, options.length - 1));
        }
        break;
      }
      case 'Escape':
      case 'Tab': {
        if (isOpen) {
          if (event.key === 'Escape') event.preventDefault();
          setIsOpen(false);
        }
        break;
      }
      default:
        break;
    }
  };

  return {
    containerRef,
    triggerRef,
    nativeSelectRef,
    isOpen,
    setIsOpen,
    openUpward,
    highlightedIndex,
    setHighlightedIndex,
    currentValue,
    selectedOption,
    openMenu,
    commitSelection,
    handleNativeChange,
    handleTriggerKeyDown,
  };
}
