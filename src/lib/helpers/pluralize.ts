import type { Locale } from '@/lib/i18n/types';

/**
 * Returns the grammatically correct Russian word form for an integer count.
 * Forms tuple: [1 (singular), 2-4 (few), 5-0 (many)].
 */
export function pluralizeRu(
  count: number,
  forms: readonly [string, string, string],
): string {
  const abs = Math.abs(Math.trunc(count));
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  if (mod100 >= 11 && mod100 <= 19) {
    return forms[2];
  }
  if (mod10 === 1) {
    return forms[0];
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return forms[1];
  }
  return forms[2];
}

export function pluralizeProducts(count: number, locale: Locale = 'ru'): string {
  if (locale === 'en') {
    return Math.abs(Math.trunc(count)) === 1 ? 'Product' : 'Products';
  }
  return pluralizeRu(count, ['Продукт', 'Продукта', 'Продуктов']);
}
