'use client';

import { useEffect } from 'react';
import { getPaginationBounds } from '@/lib/helpers';

interface UsePaginationClampParams {
  page: number;
  pageSize: number;
  totalItems: number;
  isReady: boolean;
  onClampPage: (clampedPage: number) => void;
}

export function usePaginationClamp({
  page,
  pageSize,
  totalItems,
  isReady,
  onClampPage,
}: UsePaginationClampParams): void {
  useEffect(() => {
    if (!isReady) return;
    const { totalPages } = getPaginationBounds(page, pageSize, totalItems);
    if (page > totalPages) {
      onClampPage(totalPages);
    }
  }, [isReady, page, pageSize, totalItems, onClampPage]);
}
