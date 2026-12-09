export function isSafeImageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) {
    return false;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || /[\x00-\x1f\x7f]/.test(trimmed)) {
    return false;
  }

  // Allow same-origin relative paths, but block protocol-relative "//evil.com"
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
