export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  preferredMimeType?: 'image/webp' | 'image/jpeg';
}

const DEFAULT_MAX_DIMENSION = 1200;
const DEFAULT_QUALITY = 0.82;

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0 || maxDimension <= 0) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }

  const longestSide = Math.max(width, height);
  if (longestSide <= maxDimension) {
    return { width, height };
  }

  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    const timeoutId = setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image decode timed out'));
    }, 3000);

    img.onload = () => {
      clearTimeout(timeoutId);
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timeoutId);
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image'));
    };
    img.src = objectUrl;
  });
}

function replaceExtension(filename: string, mimeType: string): string {
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const base = filename.replace(/\.[^/.]+$/, '') || 'product';
  return `${base}.${ext}`;
}

/**
 * Compresses and downscales an image client-side using Canvas before upload.
 * Converts to WebP (with JPEG fallback) at quality 0.82 and max 1200px side.
 * Returns the original file if compression does not reduce size or is unavailable.
 */
export async function compressProductImage(
  file: File,
  options: CompressImageOptions = {},
): Promise<File> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return file;
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const preferredMime = options.preferredMimeType ?? 'image/webp';

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return file;
  }

  let source: ImageBitmap | HTMLImageElement;
  let sourceWidth: number;
  let sourceHeight: number;
  let closeBitmap: (() => void) | undefined;

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      sourceWidth = bitmap.width;
      sourceHeight = bitmap.height;
      closeBitmap = () => bitmap.close();
    } else {
      const img = await loadImageElement(file);
      source = img;
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
    }
  } catch {
    return file;
  }

  try {
    const target = computeScaledDimensions(
      sourceWidth,
      sourceHeight,
      maxDimension,
    );
    canvas.width = target.width;
    canvas.height = target.height;

    ctx.drawImage(source, 0, 0, target.width, target.height);

    let blob = await canvasToBlob(canvas, preferredMime, quality);
    if (!blob || (preferredMime === 'image/webp' && blob.type !== 'image/webp')) {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }

    if (!blob || blob.size === 0 || blob.size >= file.size) {
      return file;
    }

    const finalMime = blob.type || 'image/jpeg';
    return new File([blob], replaceExtension(file.name, finalMime), {
      type: finalMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    closeBitmap?.();
  }
}
