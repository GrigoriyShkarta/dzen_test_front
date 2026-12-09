export interface CurrencyPrice {
  value: number;
  symbol: string;
  isDefault: boolean;
}

const CURRENCY_DISPLAY_SUFFIX: Record<string, string> = {
  USD: '$',
  EUR: '€',
  UAH: 'UAH',
};

/**
 * Formats a numeric amount and currency symbol safely without assuming exchange rates.
 */
export function formatCurrencyAmount(
  value: number | string | null | undefined,
  symbol: string | null | undefined,
): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return '—';
  }

  const normalizedSymbol = (symbol ?? '').trim().toUpperCase();
  const hasFraction = Math.round(numeric * 100) % 100 !== 0;

  const formattedNumber = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })
    .format(numeric)
    .replace(/\u00A0/g, ' ')
    .replace(',', '.');

  if (!normalizedSymbol) {
    return formattedNumber;
  }

  const suffix = CURRENCY_DISPLAY_SUFFIX[normalizedSymbol] ?? normalizedSymbol;
  return `${formattedNumber} ${suffix}`;
}

/**
 * Orders secondary currencies (e.g. USD) above the default currency (e.g. UAH),
 * matching the layout of the reference design.
 */
export function sortPrices<T extends CurrencyPrice>(
  prices: readonly T[] | null | undefined,
): T[] {
  if (!prices || prices.length === 0) {
    return [];
  }

  return [...prices].sort((a, b) => {
    if (a.isDefault !== b.isDefault) {
      return a.isDefault ? 1 : -1;
    }
    if (a.symbol === 'USD' && b.symbol !== 'USD') return -1;
    if (b.symbol === 'USD' && a.symbol !== 'USD') return 1;
    return a.symbol.localeCompare(b.symbol);
  });
}
