/**
 * Benchmark comparing AssemblyScript WebAssembly vs plain JS BigInt aggregation
 * across realistic batch sizes (100 to 100,000 items), including linear-memory
 * marshaling overhead.
 *
 * Usage:
 *   npm run benchmark:wasm
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

const WASM_PATH = path.resolve(process.cwd(), 'public/wasm/inventory-calc.wasm');
const BATCH_SIZES = [100, 10_000, 50_000, 100_000];
const ITERATIONS = 10;

function generateDataset(size) {
  const items = new Array(size);
  for (let i = 0; i < size; i++) {
    const usd = ((i * 37) % 1999) + 0.99;
    const uah = Number((usd * 41.25).toFixed(2));
    items[i] = {
      isNew: i % 3 !== 0,
      usd,
      uah,
    };
  }
  return items;
}

function runJsAggregation(items) {
  let totalUsdCents = 0n;
  let totalUahCents = 0n;
  let newCount = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    totalUsdCents += BigInt(Math.round(item.usd * 100));
    totalUahCents += BigInt(Math.round(item.uah * 100));
    if (item.isNew) newCount++;
  }

  return { totalUsdCents, totalUahCents, newCount };
}

function runWasmAggregation(wasm, items) {
  const count = items.length;
  const basePtr = wasm.ensureCapacity(count * 17);
  const usdPtr = basePtr;
  const uahPtr = basePtr + count * 8;
  const flagsPtr = basePtr + count * 16;

  const buffer = wasm.memory.buffer;
  const usdView = new Float64Array(buffer, usdPtr, count);
  const uahView = new Float64Array(buffer, uahPtr, count);
  const flagsView = new Uint8Array(buffer, flagsPtr, count);

  const marshalStart = performance.now();
  for (let i = 0; i < count; i++) {
    const item = items[i];
    usdView[i] = item.usd;
    uahView[i] = item.uah;
    flagsView[i] = item.isNew ? 1 : 0;
  }
  const marshalEnd = performance.now();

  const totalUsdCents = wasm.sumCentsFromF64(usdPtr, count);
  const totalUahCents = wasm.sumCentsFromF64(uahPtr, count);
  const newCount = wasm.countMatchingFlag(flagsPtr, count, 1);
  const computeEnd = performance.now();

  return {
    totalUsdCents,
    totalUahCents,
    newCount,
    marshalMs: marshalEnd - marshalStart,
    computeMs: computeEnd - marshalEnd,
    totalMs: computeEnd - marshalStart,
  };
}

async function main() {
  const bytes = await readFile(WASM_PATH);
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const wasm = instance.exports;

  // Warmup JIT & WASM memory
  const warmup = generateDataset(1_000);
  runJsAggregation(warmup);
  runWasmAggregation(wasm, warmup);

  const rows = [];

  for (const size of BATCH_SIZES) {
    const dataset = generateDataset(size);

    let jsSumMs = 0;
    let wasmMarshalSumMs = 0;
    let wasmComputeSumMs = 0;
    let wasmTotalSumMs = 0;
    let jsCheck;
    let wasmCheck;

    for (let iter = 0; iter < ITERATIONS; iter++) {
      const t0 = performance.now();
      jsCheck = runJsAggregation(dataset);
      jsSumMs += performance.now() - t0;

      wasmCheck = runWasmAggregation(wasm, dataset);
      wasmMarshalSumMs += wasmCheck.marshalMs;
      wasmComputeSumMs += wasmCheck.computeMs;
      wasmTotalSumMs += wasmCheck.totalMs;
    }

    if (
      jsCheck.totalUsdCents !== wasmCheck.totalUsdCents ||
      jsCheck.totalUahCents !== wasmCheck.totalUahCents ||
      jsCheck.newCount !== wasmCheck.newCount
    ) {
      throw new Error(`Mismatch between JS and WASM results for size=${size}`);
    }

    const jsAvg = jsSumMs / ITERATIONS;
    const wasmComputeAvg = wasmComputeSumMs / ITERATIONS;
    const wasmMarshalAvg = wasmMarshalSumMs / ITERATIONS;
    const wasmTotalAvg = wasmTotalSumMs / ITERATIONS;

    rows.push({
      items: size,
      jsBigIntMs: Number(jsAvg.toFixed(3)),
      wasmComputeMs: Number(wasmComputeAvg.toFixed(3)),
      wasmMarshalMs: Number(wasmMarshalAvg.toFixed(3)),
      wasmTotalMs: Number(wasmTotalAvg.toFixed(3)),
      computeSpeedup: `${(jsAvg / Math.max(wasmComputeAvg, 0.001)).toFixed(2)}x`,
      endToEndSpeedup: `${(jsAvg / Math.max(wasmTotalAvg, 0.001)).toFixed(2)}x`,
    });
  }

  console.log('=== JS BigInt vs AssemblyScript WASM Benchmark (avg over 10 runs) ===');
  console.table(rows);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
