import { describe, expect, it } from 'vitest';
import {
  buildPaginationTokens,
  cn,
  convertUahToUsd,
  convertUsdToUah,
  formatSerialNumber,
  getPaginationBounds,
  getProductConditionLabel,
  getProductDotVariant,
  getProductStatusLabel,
  getSocketStatusLabel,
  isRouteActive,
  isSafeImageUrl,
  parsePageSize,
  pluralizeProducts,
  pluralizeRu,
  sanitizePriceInput,
} from './index';

describe('helpers', () => {
  it('pluralizes Russian nouns and products count accurately', () => {
    expect(pluralizeProducts(0)).toBe('Продуктов');
    expect(pluralizeProducts(1)).toBe('Продукт');
    expect(pluralizeProducts(2)).toBe('Продукта');
    expect(pluralizeProducts(4)).toBe('Продукта');
    expect(pluralizeProducts(5)).toBe('Продуктов');
    expect(pluralizeProducts(11)).toBe('Продуктов');
    expect(pluralizeProducts(14)).toBe('Продуктов');
    expect(pluralizeProducts(21)).toBe('Продукт');
    expect(pluralizeProducts(23)).toBe('Продукта');
    expect(pluralizeRu(-2, ['день', 'дня', 'дней'])).toBe('дня');
  });

  it('joins truthy class names with cn', () => {
    expect(cn('btn', false, null, undefined, 'btn-sm', '')).toBe(
      'btn btn-sm',
    );
  });

  it('formats product labels and dot variants consistently', () => {
    expect(formatSerialNumber('12.3456789')).toBe('SN-12.3456789');
    expect(getProductStatusLabel(true)).toBe('Свободен');
    expect(getProductStatusLabel(false)).toBe('В ремонте');
    expect(getProductConditionLabel(true)).toBe('новый');
    expect(getProductConditionLabel(false)).toBe('Б / У');
    expect(getProductDotVariant(true)).toBe('new');
    expect(getProductDotVariant(false)).toBe('used');
  });

  it('checks active routes accurately', () => {
    expect(isRouteActive('/orders', '/orders')).toBe(true);
    expect(isRouteActive('/orders/12', '/orders')).toBe(true);
    expect(isRouteActive('/orders-archive', '/orders')).toBe(false);
    expect(isRouteActive('/products', '/orders')).toBe(false);
  });

  it('maps socket status to human-readable labels', () => {
    expect(getSocketStatusLabel('connected')).toBe('Онлайн');
    expect(getSocketStatusLabel('connecting')).toBe('Подключение...');
    expect(getSocketStatusLabel('disconnected')).toBe('Нет связи');
  });

  it('sanitizes price inputs by stripping leading zeros and invalid chars', () => {
    expect(sanitizePriceInput('000000000100')).toBe('100');
    expect(sanitizePriceInput('00')).toBe('0');
    expect(sanitizePriceInput('000.5')).toBe('0.5');
    expect(sanitizePriceInput('.75')).toBe('0.75');
    expect(sanitizePriceInput('12,345')).toBe('12.34');
    expect(sanitizePriceInput('-12e5.9.8')).toBe('125.98');
    expect(sanitizePriceInput('123456789012.345')).toBe('1234567890.34');
    expect(sanitizePriceInput('abc')).toBe('');
  });

  it('computes pagination bounds, tokens, and page size parsing accurately', () => {
    expect(parsePageSize('20')).toBe(20);
    expect(parsePageSize(50)).toBe(50);
    expect(parsePageSize('99')).toBe(10);

    expect(getPaginationBounds(1, 10, 25)).toEqual({
      totalPages: 3,
      safePage: 1,
      rangeStart: 1,
      rangeEnd: 10,
    });
    expect(getPaginationBounds(3, 10, 25)).toEqual({
      totalPages: 3,
      safePage: 3,
      rangeStart: 21,
      rangeEnd: 25,
    });

    expect(buildPaginationTokens(1, 3)).toEqual([1, 2, 3]);
    expect(buildPaginationTokens(5, 10)).toEqual([
      1,
      'start-ellipsis',
      4,
      5,
      6,
      'end-ellipsis',
      10,
    ]);
  });

  it('converts USD and UAH bidirectionally and clamps to MAX_PRODUCT_PRICE', () => {
    expect(convertUsdToUah('100', 41.5)).toBe('4150');
    expect(convertUsdToUah('10', 41.25)).toBe('412.50');
    expect(convertUsdToUah('', 41.5)).toBe('');
    expect(convertUsdToUah('0', 41.5)).toBe('0');

    expect(convertUahToUsd('4150', 41.5)).toBe('100');
    expect(convertUahToUsd('1000', 41.5)).toBe('24.10');
    expect(convertUahToUsd('', 41.5)).toBe('');

    expect(convertUsdToUah('9999999999', 41.5)).toBe('9999999999.99');
  });

  it('validates image URLs and blocks unsafe schemes', () => {
    expect(isSafeImageUrl('https://cdn.example.com/monitor.png')).toBe(true);
    expect(isSafeImageUrl('http://localhost:4000/uploads/img.jpg')).toBe(true);
    expect(isSafeImageUrl('/icons/icon.svg')).toBe(true);

    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(
      false,
    );
    expect(isSafeImageUrl('//evil.example.com/img.png')).toBe(false);
    expect(isSafeImageUrl('ftp://files.example.com/img.png')).toBe(false);
    expect(isSafeImageUrl('')).toBe(false);
    expect(isSafeImageUrl(null)).toBe(false);
  });
});
