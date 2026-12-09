import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  aggregateInventoryJsFallback,
  aggregateInventoryWithWasm,
  type BatchInventoryItem,
  instantiateInventoryWasmFromBytes,
} from './index';

const WASM_BINARY_PATH = resolve(
  process.cwd(),
  'public/wasm/inventory-calc.wasm',
);

describe('inventory-calc WebAssembly module', () => {
  it('eliminates IEEE-754 float drift using exact i64 cent arithmetic in WASM', async () => {
    const bytes = readFileSync(WASM_BINARY_PATH);
    const wasm = await instantiateInventoryWasmFromBytes(bytes);

    const items: BatchInventoryItem[] = [
      {
        isNew: true,
        price: [
          { value: 0.1, symbol: 'USD', isDefault: false },
          { value: 19.99, symbol: 'UAH', isDefault: true },
        ],
      },
      {
        isNew: false,
        price: [
          { value: 0.2, symbol: 'USD', isDefault: false },
          { value: 19.99, symbol: 'UAH', isDefault: true },
        ],
      },
      {
        isNew: true,
        price: [
          { value: 1500.85, symbol: 'USD', isDefault: false },
          { value: 19.99, symbol: 'UAH', isDefault: true },
        ],
      },
    ];

    const wasmSummary = aggregateInventoryWithWasm(wasm, items);
    const jsSummary = aggregateInventoryJsFallback(items);

    expect(wasmSummary.engine).toBe('wasm');
    expect(wasmSummary.count).toBe(3);
    expect(wasmSummary.newCount).toBe(2);
    expect(wasmSummary.usedCount).toBe(1);
    expect(wasmSummary.totalUsdCents).toBe(BigInt(150115));
    expect(wasmSummary.totalUsd).toBe(1501.15);
    expect(wasmSummary.totalUahCents).toBe(BigInt(5997));
    expect(wasmSummary.totalUah).toBe(59.97);

    expect(jsSummary.totalUsdCents).toBe(wasmSummary.totalUsdCents);
    expect(jsSummary.totalUahCents).toBe(wasmSummary.totalUahCents);
    expect(jsSummary.newCount).toBe(wasmSummary.newCount);
    expect(jsSummary.usedCount).toBe(wasmSummary.usedCount);
  });

  it('dynamically grows WASM linear memory and aggregates a 100,000-item batch accurately', async () => {
    const bytes = readFileSync(WASM_BINARY_PATH);
    const wasm = await instantiateInventoryWasmFromBytes(bytes);

    const batchSize = 100_000;
    const largeBatch: BatchInventoryItem[] = Array.from(
      { length: batchSize },
      (_, index) => ({
        isNew: index % 4 !== 0,
        price: [
          { value: 12.34, symbol: 'USD', isDefault: false },
          { value: 505.94, symbol: 'UAH', isDefault: true },
        ],
      }),
    );

    const result = aggregateInventoryWithWasm(wasm, largeBatch);

    expect(result.count).toBe(100_000);
    expect(result.newCount).toBe(75_000);
    expect(result.usedCount).toBe(25_000);
    expect(result.totalUsdCents).toBe(BigInt(123_400_000));
    expect(result.totalUsd).toBe(1_234_000);
    expect(result.totalUahCents).toBe(BigInt(5_059_400_000));
    expect(result.totalUah).toBe(50_594_000);
    expect(wasm.memory.buffer.byteLength).toBeGreaterThanOrEqual(
      1024 + batchSize * 17,
    );
  });
});
