import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  compressProductImage,
  computeScaledDimensions,
} from './image-compress';

describe('image-compress', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('scales dimensions proportionally when exceeding maxDimension and preserves smaller images', () => {
    expect(computeScaledDimensions(2400, 1200, 1200)).toEqual({
      width: 1200,
      height: 600,
    });
    expect(computeScaledDimensions(800, 600, 1200)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it('compresses large image to smaller WebP File using canvas', async () => {
    const closeMock = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({
        width: 2400,
        height: 1600,
        close: closeMock,
      }),
    );

    const drawImage = vi.fn();
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage })),
      toBlob: vi.fn((cb: (blob: Blob | null) => void, mime: string) => {
        cb(new Blob(['tiny-webp'], { type: mime }));
      }),
    };

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return fakeCanvas as unknown as HTMLCanvasElement;
      }
      return originalCreateElement(tag);
    });

    const originalFile = new File(
      [new Uint8Array(5000)],
      'camera-photo.jpg',
      { type: 'image/jpeg' },
    );

    const compressed = await compressProductImage(originalFile);

    expect(fakeCanvas.width).toBe(1200);
    expect(fakeCanvas.height).toBe(800);
    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(compressed.type).toBe('image/webp');
    expect(compressed.name).toBe('camera-photo.webp');
    expect(compressed.size).toBeLessThan(originalFile.size);
  });

  it('returns original file if compressed output is not smaller', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({
        width: 100,
        height: 100,
        close: vi.fn(),
      }),
    );

    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage: vi.fn() })),
      toBlob: vi.fn((cb: (blob: Blob | null) => void, mime: string) => {
        cb(new Blob([new Uint8Array(200)], { type: mime }));
      }),
    };

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return fakeCanvas as unknown as HTMLCanvasElement;
      }
      return originalCreateElement(tag);
    });

    const tinyOriginal = new File(['abc'], 'tiny.png', { type: 'image/png' });
    const result = await compressProductImage(tinyOriginal);

    expect(result).toBe(tinyOriginal);
  });
});
