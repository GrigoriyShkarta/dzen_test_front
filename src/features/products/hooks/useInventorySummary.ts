'use client';

import { useEffect, useState } from 'react';
import type { ProductDto } from '@/features/products/types/product.types';
import {
  aggregateInventoryBatch,
  type InventoryBatchSummary,
} from '@/lib/wasm';

export function useInventorySummary(
  products: readonly ProductDto[] | undefined,
): InventoryBatchSummary | null {
  const [summary, setSummary] = useState<InventoryBatchSummary | null>(null);

  useEffect(() => {
    if (!products) {
      return;
    }

    let cancelled = false;

    void aggregateInventoryBatch(products).then((result) => {
      if (!cancelled) {
        setSummary(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [products]);

  return products ? summary : null;
}
