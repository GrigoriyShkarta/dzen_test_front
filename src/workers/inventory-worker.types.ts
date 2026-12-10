import type { BatchInventoryItem } from '@/lib/wasm/inventory-wasm';

export interface InventoryWorkerRequest {
  id: number;
  type: 'AGGREGATE_INVENTORY';
  items: readonly BatchInventoryItem[];
}

export interface SerializedInventoryBatchSummary {
  count: number;
  newCount: number;
  usedCount: number;
  totalUsdCents: string;
  totalUahCents: string;
  totalUsd: number;
  totalUah: number;
  engine: 'worker-wasm' | 'worker-js';
}

export type InventoryWorkerResponse =
  | {
      id: number;
      ok: true;
      summary: SerializedInventoryBatchSummary;
    }
  | {
      id: number;
      ok: false;
      error: string;
    };
