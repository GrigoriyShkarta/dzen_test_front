import { aggregateInventoryBatch } from '@/lib/wasm/inventory-wasm';
import type {
  InventoryWorkerRequest,
  InventoryWorkerResponse,
} from './inventory-worker.types';

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<InventoryWorkerRequest>) => void) | null;
  postMessage: (message: InventoryWorkerResponse) => void;
};

workerScope.onmessage = (event: MessageEvent<InventoryWorkerRequest>) => {
  const payload = event.data;
  if (!payload || payload.type !== 'AGGREGATE_INVENTORY') {
    return;
  }

  void aggregateInventoryBatch(payload.items)
    .then((summary) => {
      const response: InventoryWorkerResponse = {
        id: payload.id,
        ok: true,
        summary: {
          count: summary.count,
          newCount: summary.newCount,
          usedCount: summary.usedCount,
          totalUsdCents: summary.totalUsdCents.toString(),
          totalUahCents: summary.totalUahCents.toString(),
          totalUsd: summary.totalUsd,
          totalUah: summary.totalUah,
          engine: summary.engine === 'wasm' ? 'worker-wasm' : 'worker-js',
        },
      };
      workerScope.postMessage(response);
    })
    .catch((error: unknown) => {
      const response: InventoryWorkerResponse = {
        id: payload.id,
        ok: false,
        error:
          error instanceof Error ? error.message : 'Worker aggregation failed',
      };
      workerScope.postMessage(response);
    });
};
