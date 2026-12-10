import { describe, expect, it } from 'vitest';
import { formatCurrencyAmount, sortPrices } from './currency-format';

describe('currency-format utilities', () => {
  it('formats USD and UAH amounts cleanly', () => {
    expect(formatCurrencyAmount(2500, 'USD')).toBe('2 500 $');
    expect(formatCurrencyAmount(2500.85, 'USD')).toBe('2 500.85 $');
    expect(formatCurrencyAmount(250000.5, 'UAH')).toBe('250 000.50 UAH');
    expect(formatCurrencyAmount(50, 'UAH')).toBe('50 UAH');
  });

  it('returns fallback dash for null, undefined, or non-finite values', () => {
    expect(formatCurrencyAmount(null, 'USD')).toBe('—');
    expect(formatCurrencyAmount(undefined, 'UAH')).toBe('—');
    expect(formatCurrencyAmount('abc', 'USD')).toBe('—');
    expect(formatCurrencyAmount(Number.NaN, 'USD')).toBe('—');
  });

  it('sorts non-default currency before default currency', () => {
    const sorted = sortPrices([
      { value: 2600, symbol: 'UAH', isDefault: true },
      { value: 100, symbol: 'USD', isDefault: false },
    ]);

    expect(sorted.map((p) => p.symbol)).toEqual(['USD', 'UAH']);
  });
});
