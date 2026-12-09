export const MAX_PRODUCT_PRICE = 9_999_999_999.99;
export const DEFAULT_USD_UAH_RATE = 41.5;

export function sanitizePriceInput(raw: string): string {
  const cleaned = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  if (!cleaned) {
    return '';
  }

  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) {
    const normalizedInt = cleaned.replace(/^0+(?=\d)/, '');
    return normalizedInt.slice(0, 10);
  }

  const intRaw = cleaned.slice(0, dotIndex);
  const fracRaw = cleaned.slice(dotIndex + 1).replace(/\./g, '');

  const normalizedInt = (intRaw ? intRaw.replace(/^0+(?=\d)/, '') : '0').slice(
    0,
    10,
  );
  const normalizedFrac = fracRaw.slice(0, 2);

  return `${normalizedInt}.${normalizedFrac}`;
}

function formatConvertedAmount(rawValue: number): string {
  const clamped = Math.min(Math.max(0, rawValue), MAX_PRODUCT_PRICE);
  const rounded = Math.round(clamped * 100) / 100;
  if (rounded === 0) {
    return '0';
  }
  return rounded.toFixed(2).replace(/\.00$/, '');
}

export function convertUsdToUah(usdInput: string, rate: number): string {
  const trimmed = usdInput.trim();
  if (!trimmed || trimmed === '.' || !Number.isFinite(rate) || rate <= 0) {
    return '';
  }

  const usd = Number(trimmed);
  if (!Number.isFinite(usd) || usd < 0) {
    return '';
  }

  return formatConvertedAmount(usd * rate);
}

export function convertUahToUsd(uahInput: string, rate: number): string {
  const trimmed = uahInput.trim();
  if (!trimmed || trimmed === '.' || !Number.isFinite(rate) || rate <= 0) {
    return '';
  }

  const uah = Number(trimmed);
  if (!Number.isFinite(uah) || uah < 0) {
    return '';
  }

  return formatConvertedAmount(uah / rate);
}
