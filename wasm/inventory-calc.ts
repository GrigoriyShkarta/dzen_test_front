const SCRATCH_OFFSET: i32 = 1024;
const WASM_PAGE_BYTES: i32 = 65536;

export function getScratchOffset(): i32 {
  return SCRATCH_OFFSET;
}

export function ensureCapacity(byteLength: i32): i32 {
  if (byteLength <= 0) {
    return SCRATCH_OFFSET;
  }

  const requiredBytes: i32 = SCRATCH_OFFSET + byteLength;
  const currentBytes: i32 = memory.size() << 16;

  if (requiredBytes > currentBytes) {
    const missingBytes: i32 = requiredBytes - currentBytes;
    const additionalPages: i32 = (missingBytes + WASM_PAGE_BYTES - 1) >> 16;
    memory.grow(additionalPages);
  }

  return SCRATCH_OFFSET;
}

export function sumCentsFromF64(ptr: usize, count: i32): i64 {
  let totalCents: i64 = 0;

  for (let i: i32 = 0; i < count; i++) {
    const val: f64 = load<f64>(ptr + (<usize>(i << 3)));
    if (isFinite(val) && val > 0.0) {
      totalCents += <i64>Math.round(val * 100.0);
    }
  }

  return totalCents;
}

export function countMatchingFlag(ptr: usize, count: i32, target: u8): i32 {
  let matched: i32 = 0;

  for (let i: i32 = 0; i < count; i++) {
    if (load<u8>(ptr + <usize>i) == target) {
      matched++;
    }
  }

  return matched;
}
