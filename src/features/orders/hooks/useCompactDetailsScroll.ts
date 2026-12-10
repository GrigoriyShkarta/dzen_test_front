'use client';

import { useCallback, useEffect, useRef } from 'react';

export function useCompactDetailsScroll(selectedOrderId: number | null) {
  const detailsPanelRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  const scrollToDetailsOnCompactViewport = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(max-width: 1199.98px)').matches
    ) {
      return;
    }

    const element = detailsPanelRef.current;
    if (!element || typeof element.scrollIntoView !== 'function') {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    element.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  useEffect(() => {
    if (!pendingScrollRef.current || selectedOrderId === null) return;
    pendingScrollRef.current = false;
    scrollToDetailsOnCompactViewport();
  }, [selectedOrderId, scrollToDetailsOnCompactViewport]);

  const scheduleScroll = useCallback(() => {
    pendingScrollRef.current = true;
  }, []);

  return {
    detailsPanelRef,
    scrollToDetailsOnCompactViewport,
    scheduleScroll,
  };
}
