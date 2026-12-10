import {
  aggregateInventoryBatch,
  type BatchInventoryItem,
  type InventoryBatchSummary,
} from '@/lib/wasm/inventory-wasm';
import type {
  InventoryWorkerRequest,
  InventoryWorkerResponse,
} from '@/workers/inventory-worker.types';

export const DEFAULT_WORKER_TIMEOUT_MS = 5_000;

interface PendingRequest {
  resolve: (summary: InventoryBatchSummary) => void;
  reject: (reason: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
}

let sharedWorker: Worker | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();

function rejectAllPending(error: Error): void {
  pendingRequests.forEach(({ reject, timeoutId }) => {
    clearTimeout(timeoutId);
    reject(error);
  });
  pendingRequests.clear();
}

function getOrCreateWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }

  if (sharedWorker) {
    return sharedWorker;
  }

  try {
    const worker = new Worker(
      new URL('../../workers/inventory.worker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<InventoryWorkerResponse>) => {
      const response = event.data;
      if (!response || typeof response.id !== 'number') {
        return;
      }

      const pending = pendingRequests.get(response.id);
      if (!pending) {
        return;
      }
      pendingRequests.delete(response.id);
      clearTimeout(pending.timeoutId);

      if (!response.ok) {
        pending.reject(new Error(response.error));
        return;
      }

      pending.resolve({
        count: response.summary.count,
        newCount: response.summary.newCount,
        usedCount: response.summary.usedCount,
        totalUsdCents: BigInt(response.summary.totalUsdCents),
        totalUahCents: BigInt(response.summary.totalUahCents),
        totalUsd: response.summary.totalUsd,
        totalUah: response.summary.totalUah,
        engine: response.summary.engine,
      });
    };

    worker.onerror = () => {
      terminateInventoryWorker();
      rejectAllPending(new Error('Inventory Web Worker failed'));
    };

    sharedWorker = worker;
    return worker;
  } catch {
    return null;
  }
}

export function terminateInventoryWorker(): void {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
}

export async function aggregateInventoryInWorker(
  items: readonly BatchInventoryItem[],
  options?: { timeoutMs?: number },
): Promise<InventoryBatchSummary> {
  const worker = getOrCreateWorker();
  if (!worker) {
    return aggregateInventoryBatch(items);
  }

  const timeoutMs =
    options?.timeoutMs !== undefined && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_WORKER_TIMEOUT_MS;
  const id = nextRequestId++;
  const payload: InventoryWorkerRequest = {
    id,
    type: 'AGGREGATE_INVENTORY',
    items: items.map((item) => ({
      isNew: item.isNew,
      price: item.price,
    })),
  };

  try {
    return await new Promise<InventoryBatchSummary>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        if (!pendingRequests.has(id)) {
          return;
        }
        pendingRequests.delete(id);
        terminateInventoryWorker();
        reject(new Error(`Inventory Web Worker timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      pendingRequests.set(id, { resolve, reject, timeoutId });
      worker.postMessage(payload);
    });
  } catch {
    return aggregateInventoryBatch(items);
  }
}
