import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BatchInventoryItem } from '@/lib/wasm';
import type {
  InventoryWorkerRequest,
  InventoryWorkerResponse,
} from '@/workers/inventory-worker.types';
import {
  aggregateInventoryInWorker,
  terminateInventoryWorker,
} from './inventory-worker-client';

const sampleItems: BatchInventoryItem[] = [
  {
    isNew: true,
    price: [
      { value: 100.5, symbol: 'USD', isDefault: false },
      { value: 4150.25, symbol: 'UAH', isDefault: true },
    ],
  },
  {
    isNew: false,
    price: [
      { value: 49.5, symbol: 'USD', isDefault: false },
      { value: 2050.75, symbol: 'UAH', isDefault: true },
    ],
  },
];

describe('inventory-worker-client', () => {
  beforeEach(() => {
    terminateInventoryWorker();
  });

  afterEach(() => {
    terminateInventoryWorker();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reuses a single Web Worker instance and resolves correlated worker-wasm results', async () => {
    let createdCount = 0;

    class MockWorker {
      onmessage: ((event: MessageEvent<InventoryWorkerResponse>) => void) | null =
        null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      terminate = vi.fn();

      constructor() {
        createdCount += 1;
      }

      postMessage = vi.fn((req: InventoryWorkerRequest) => {
        queueMicrotask(() => {
          this.onmessage?.({
            data: {
              id: req.id,
              ok: true,
              summary: {
                count: req.items.length,
                newCount: 1,
                usedCount: 1,
                totalUsdCents: '15000',
                totalUahCents: '620100',
                totalUsd: 150,
                totalUah: 6201,
                engine: 'worker-wasm',
              },
            },
          } as MessageEvent<InventoryWorkerResponse>);
        });
      });
    }

    vi.stubGlobal('Worker', MockWorker);

    const [res1, res2] = await Promise.all([
      aggregateInventoryInWorker(sampleItems),
      aggregateInventoryInWorker(sampleItems),
    ]);

    expect(createdCount).toBe(1);
    expect(res1.engine).toBe('worker-wasm');
    expect(res1.totalUsdCents).toBe(BigInt(15000));
    expect(res1.totalUahCents).toBe(BigInt(620100));
    expect(res2.totalUsd).toBe(150);
  });

  it('falls back to main-thread aggregation when Worker is unavailable or errors', async () => {
    vi.stubGlobal('Worker', undefined);

    const fallbackResult = await aggregateInventoryInWorker(sampleItems);
    expect(fallbackResult.count).toBe(2);
    expect(fallbackResult.newCount).toBe(1);
    expect(fallbackResult.usedCount).toBe(1);
    expect(fallbackResult.totalUsd).toBe(150);
    expect(fallbackResult.totalUah).toBe(6201);

    class FailingWorker {
      onmessage: ((event: MessageEvent<InventoryWorkerResponse>) => void) | null =
        null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      terminate = vi.fn();
      postMessage = vi.fn(() => {
        queueMicrotask(() => {
          this.onerror?.(new ErrorEvent('error'));
        });
      });
    }

    vi.stubGlobal('Worker', FailingWorker);

    const recoveredResult = await aggregateInventoryInWorker(sampleItems);
    expect(recoveredResult.totalUsd).toBe(150);
    expect(recoveredResult.totalUah).toBe(6201);
  });

  it('terminates a hung Worker after timeout and falls back to main-thread aggregation', async () => {
    const terminateSpy = vi.fn();

    class HungWorker {
      onmessage: ((event: MessageEvent<InventoryWorkerResponse>) => void) | null =
        null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      terminate = terminateSpy;
      postMessage = vi.fn();
    }

    vi.stubGlobal('Worker', HungWorker);

    const result = await aggregateInventoryInWorker(sampleItems, {
      timeoutMs: 25,
    });

    expect(terminateSpy).toHaveBeenCalledTimes(1);
    expect(result.count).toBe(2);
    expect(result.totalUsd).toBe(150);
    expect(result.totalUah).toBe(6201);
  });
});
