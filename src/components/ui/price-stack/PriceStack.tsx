'use client';

import {
  CurrencyPrice,
  formatCurrencyAmount,
  sortPrices,
} from '@/lib/format/currency-format';
import { cn } from '@/lib/helpers';
import styles from './PriceStack.module.scss';

export interface PriceStackProps {
  prices: readonly CurrencyPrice[] | null | undefined;
  className?: string;
}

export function PriceStack({ prices, className }: PriceStackProps) {
  const sorted = sortPrices(prices);

  return (
    <div className={cn(styles['price-stack'], className)}>
      {sorted.length === 0 ? (
        <span className={styles['price-stack__secondary']}>—</span>
      ) : (
        sorted.map((price) => {
          const formatted = formatCurrencyAmount(price.value, price.symbol);
          return (
            <span
              key={price.symbol}
              className={
                price.isDefault
                  ? styles['price-stack__primary']
                  : styles['price-stack__secondary']
              }
              title={formatted}
            >
              {formatted}
            </span>
          );
        })
      )}
    </div>
  );
}
