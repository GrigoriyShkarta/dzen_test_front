'use client';

import { useEffect, useState } from 'react';
import {
  fetchUsdUahRate,
  getFallbackUsdUahRate,
  type UsdUahRateInfo,
} from '@/lib/format/exchange-rate';
import type { Dictionary } from '@/lib/i18n';

export function useUsdUahRate(
  enabled: boolean,
  messages: Pick<
    Dictionary['products'],
    'exchangeRateNbuHint' | 'exchangeRateFallbackHint'
  >,
) {
  const [rateInfo, setRateInfo] = useState<UsdUahRateInfo>(() => ({
    rate: getFallbackUsdUahRate(),
    source: 'fallback',
  }));

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    void fetchUsdUahRate().then((info) => {
      if (!cancelled) {
        setRateInfo(info);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const template =
    rateInfo.source === 'nbu'
      ? messages.exchangeRateNbuHint
      : messages.exchangeRateFallbackHint;

  const rateHintText = template.replace('{rate}', rateInfo.rate.toFixed(2));

  return {
    rate: rateInfo.rate,
    source: rateInfo.source,
    rateHintText,
  };
}
