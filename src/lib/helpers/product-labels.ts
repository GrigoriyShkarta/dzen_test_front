import type { Locale } from '@/lib/i18n/types';

export function formatSerialNumber(serialNumber: string): string {
  return `SN-${serialNumber}`;
}

export function getProductStatusLabel(
  isNew: boolean,
  locale: Locale = 'ru',
): string {
  if (locale === 'en') {
    return isNew ? 'Available' : 'In repair';
  }
  return isNew ? 'Свободен' : 'В ремонте';
}

export function getProductConditionLabel(
  isNew: boolean,
  locale: Locale = 'ru',
): string {
  if (locale === 'en') {
    return isNew ? 'New' : 'Used';
  }
  return isNew ? 'новый' : 'Б / У';
}

export function getProductDotVariant(isNew: boolean): 'new' | 'used' {
  return isNew ? 'new' : 'used';
}
