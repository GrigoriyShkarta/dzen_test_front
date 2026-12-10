'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OrdersByMonthItem } from '@/features/analytics/types/analytics.types';
import { formatCurrencyAmount } from '@/lib/format/currency-format';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from '../AnalyticsPageClient/AnalyticsPageClient.module.scss';

export type AnalyticsCurrency = 'USD' | 'UAH';

interface OrdersTimelineChartProps {
  data: OrdersByMonthItem[];
  currency: AnalyticsCurrency;
  onCurrencyChange: (currency: AnalyticsCurrency) => void;
}

export function OrdersTimelineChart({
  data,
  currency,
  onCurrencyChange,
}: OrdersTimelineChartProps) {
  const { t } = useI18n();
  const dataKey = currency === 'USD' ? 'usd' : 'uah';

  return (
    <div
      className={cn(
        styles['analytics-page__card'],
        styles['analytics-page__card--wide'],
      )}
    >
      <div className={styles['analytics-page__card-header']}>
        <div>
          <h2 className={styles['analytics-page__card-title']}>
            {t.analytics.ordersTimelineTitle}
          </h2>
          <p className={styles['analytics-page__card-subtitle']}>
            {t.analytics.ordersTimelineSubtitle}
          </p>
        </div>

        <div
          className={styles['analytics-page__currency-toggle']}
          role="group"
          aria-label={t.analytics.currencyLabel}
        >
          <button
            type="button"
            className={cn(
              styles['analytics-page__currency-btn'],
              currency === 'USD' &&
                styles['analytics-page__currency-btn--active'],
            )}
            aria-pressed={currency === 'USD'}
            onClick={() => onCurrencyChange('USD')}
          >
            USD
          </button>
          <button
            type="button"
            className={cn(
              styles['analytics-page__currency-btn'],
              currency === 'UAH' &&
                styles['analytics-page__currency-btn--active'],
            )}
            aria-pressed={currency === 'UAH'}
            onClick={() => onCurrencyChange('UAH')}
          >
            UAH
          </button>
        </div>
      </div>

      <div className={styles['analytics-page__chart-body']}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="ordersValueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8bc34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#8bc34a" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4eaed" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#546e7a' }} />
            <YAxis tick={{ fontSize: 12, fill: '#546e7a' }} width={76} />
            <Tooltip
              formatter={(value) =>
                formatCurrencyAmount(Number(value ?? 0), currency)
              }
            />
            <Area
              type="monotone"
              dataKey={dataKey}
              name={currency}
              stroke="#7cb342"
              strokeWidth={2.5}
              fill="url(#ordersValueGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
