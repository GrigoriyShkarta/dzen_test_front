import { DEFAULT_USD_UAH_RATE } from '@/lib/helpers';

export interface UsdUahRateInfo {
  rate: number;
  source: 'nbu' | 'fallback';
}

const NBU_USD_ENDPOINT =
  'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&json';
const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4000;

let cachedRate: { info: UsdUahRateInfo; expiresAt: number } | null = null;

export function getFallbackUsdUahRate(): number {
  const rawEnv = process.env.NEXT_PUBLIC_DEFAULT_USD_UAH_RATE;
  if (rawEnv) {
    const parsed = Number(rawEnv);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed * 100) / 100;
    }
  }
  return DEFAULT_USD_UAH_RATE;
}

export function resetExchangeRateCache(): void {
  cachedRate = null;
}

export async function fetchUsdUahRate(): Promise<UsdUahRateInfo> {
  const now = Date.now();
  if (cachedRate && cachedRate.expiresAt > now) {
    return cachedRate.info;
  }

  const fallbackInfo: UsdUahRateInfo = {
    rate: getFallbackUsdUahRate(),
    source: 'fallback',
  };

  if (typeof fetch !== 'function') {
    return fallbackInfo;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(NBU_USD_ENDPOINT, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      return fallbackInfo;
    }

    const payload: unknown = await response.json();
    if (Array.isArray(payload) && payload.length > 0) {
      const first = payload[0] as { rate?: unknown };
      const numericRate =
        typeof first?.rate === 'number' ? first.rate : Number(first?.rate);

      if (Number.isFinite(numericRate) && numericRate > 0) {
        const roundedRate = Math.round(numericRate * 100) / 100;
        const nbuInfo: UsdUahRateInfo = {
          rate: roundedRate,
          source: 'nbu',
        };
        cachedRate = {
          info: nbuInfo,
          expiresAt: now + CACHE_TTL_MS,
        };
        return nbuInfo;
      }
    }

    return fallbackInfo;
  } catch {
    return fallbackInfo;
  } finally {
    clearTimeout(timeoutId);
  }
}
