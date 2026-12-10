import type { CurrencyPrice } from '@/lib/format/currency-format';

export interface BatchInventoryItem {
  isNew: boolean;
  price: readonly CurrencyPrice[];
}

export interface InventoryBatchSummary {
  count: number;
  newCount: number;
  usedCount: number;
  totalUsdCents: bigint;
  totalUahCents: bigint;
  totalUsd: number;
  totalUah: number;
  engine: 'worker-wasm' | 'worker-js' | 'wasm' | 'js';
}

export interface InventoryWasmExports {
  memory: WebAssembly.Memory;
  getScratchOffset: () => number;
  ensureCapacity: (byteLength: number) => number;
  sumCentsFromF64: (ptr: number, count: number) => bigint;
  countMatchingFlag: (ptr: number, count: number, target: number) => number;
}

const WASM_PUBLIC_PATH = '/wasm/inventory-calc.wasm';

let cachedExportsPromise: Promise<InventoryWasmExports | null> | null = null;

function extractCurrencyValue(
  prices: readonly CurrencyPrice[],
  targetSymbol: 'USD' | 'UAH',
): number {
  for (let i = 0; i < prices.length; i++) {
    const entry = prices[i];
    const normalized = entry.symbol.trim().toUpperCase();
    if (
      normalized === targetSymbol ||
      (targetSymbol === 'USD' && normalized === '$')
    ) {
      return Number.isFinite(entry.value) && entry.value > 0 ? entry.value : 0;
    }
  }
  return 0;
}

export async function instantiateInventoryWasmFromBytes(
  bytes: BufferSource,
): Promise<InventoryWasmExports> {
  const result = await WebAssembly.instantiate(bytes, {});
  const instance =
    'instance' in result ? result.instance : (result as WebAssembly.Instance);
  return instance.exports as unknown as InventoryWasmExports;
}

export async function loadInventoryWasm(): Promise<InventoryWasmExports | null> {
  if (
    typeof self === 'undefined' ||
    typeof fetch !== 'function' ||
    typeof WebAssembly === 'undefined'
  ) {
    return null;
  }

  if (!cachedExportsPromise) {
    cachedExportsPromise = (async () => {
      try {
        if (typeof WebAssembly.instantiateStreaming === 'function') {
          try {
            const streamed = await WebAssembly.instantiateStreaming(
              fetch(WASM_PUBLIC_PATH),
              {},
            );
            return streamed.instance
              .exports as unknown as InventoryWasmExports;
          } catch {
            // Fall back to ArrayBuffer instantiation if server omits application/wasm MIME
          }
        }

        const response = await fetch(WASM_PUBLIC_PATH);
        if (!response.ok) {
          return null;
        }
        const buffer = await response.arrayBuffer();
        return await instantiateInventoryWasmFromBytes(buffer);
      } catch {
        return null;
      }
    })();
  }

  return cachedExportsPromise;
}

export function resetInventoryWasmCache(): void {
  cachedExportsPromise = null;
}

export function aggregateInventoryWithWasm(
  wasm: InventoryWasmExports,
  items: readonly BatchInventoryItem[],
): InventoryBatchSummary {
  const count = items.length;
  if (count === 0) {
    return {
      count: 0,
      newCount: 0,
      usedCount: 0,
      totalUsdCents: BigInt(0),
      totalUahCents: BigInt(0),
      totalUsd: 0,
      totalUah: 0,
      engine: 'wasm',
    };
  }

  // Layout in WASM linear memory (8-byte aligned):
  // [base .. base + count*8): USD f64[]
  // [base + count*8 .. base + count*16): UAH f64[]
  // [base + count*16 .. base + count*17): isNew u8[]
  const byteLength = count * 17;
  const basePtr = wasm.ensureCapacity(byteLength);
  const usdPtr = basePtr;
  const uahPtr = basePtr + count * 8;
  const flagsPtr = basePtr + count * 16;

  // Read memory.buffer AFTER ensureCapacity in case memory.grow() detached previous views
  const buffer = wasm.memory.buffer;
  const usdView = new Float64Array(buffer, usdPtr, count);
  const uahView = new Float64Array(buffer, uahPtr, count);
  const flagsView = new Uint8Array(buffer, flagsPtr, count);

  for (let i = 0; i < count; i++) {
    const item = items[i];
    usdView[i] = extractCurrencyValue(item.price, 'USD');
    uahView[i] = extractCurrencyValue(item.price, 'UAH');
    flagsView[i] = item.isNew ? 1 : 0;
  }

  const totalUsdCents = wasm.sumCentsFromF64(usdPtr, count);
  const totalUahCents = wasm.sumCentsFromF64(uahPtr, count);
  const newCount = wasm.countMatchingFlag(flagsPtr, count, 1);

  return {
    count,
    newCount,
    usedCount: count - newCount,
    totalUsdCents,
    totalUahCents,
    totalUsd: Number(totalUsdCents) / 100,
    totalUah: Number(totalUahCents) / 100,
    engine: 'wasm',
  };
}

export function aggregateInventoryJsFallback(
  items: readonly BatchInventoryItem[],
): InventoryBatchSummary {
  let totalUsdCents = BigInt(0);
  let totalUahCents = BigInt(0);
  let newCount = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const usd = extractCurrencyValue(item.price, 'USD');
    const uah = extractCurrencyValue(item.price, 'UAH');
    if (usd > 0) {
      totalUsdCents += BigInt(Math.round(usd * 100));
    }
    if (uah > 0) {
      totalUahCents += BigInt(Math.round(uah * 100));
    }
    if (item.isNew) {
      newCount++;
    }
  }

  return {
    count: items.length,
    newCount,
    usedCount: items.length - newCount,
    totalUsdCents,
    totalUahCents,
    totalUsd: Number(totalUsdCents) / 100,
    totalUah: Number(totalUahCents) / 100,
    engine: 'js',
  };
}

export async function aggregateInventoryBatch(
  items: readonly BatchInventoryItem[],
): Promise<InventoryBatchSummary> {
  const wasm = await loadInventoryWasm();
  if (wasm) {
    return aggregateInventoryWithWasm(wasm, items);
  }
  return aggregateInventoryJsFallback(items);
}
