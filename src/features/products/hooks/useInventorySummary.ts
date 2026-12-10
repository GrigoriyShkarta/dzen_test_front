'use client';

import { useEffect, useState } from 'react';
import type { ProductDto } from '@/features/products/types/product.types';
import type { InventoryBatchSummary } from '@/lib/wasm';
import { aggregateInventoryInWorker } from '@/lib/workers/inventory-worker-client';

export function useInventorySummary(
  products: readonly ProductDto[] | undefined,
): InventoryBatchSummary | null {
  const [summary, setSummary] = useState<InventoryBatchSummary | null>(null);

  useEffect(() => {
    if (!products) {
      return;
    }

    let cancelled = false;

    void aggregateInventoryInWorker(products).then((result) => {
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
