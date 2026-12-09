'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ConditionBreakdown,
  WarrantyBreakdown,
} from '@/features/analytics/types/analytics.types';
import { useI18n } from '@/lib/i18n';
import styles from '../AnalyticsPageClient/AnalyticsPageClient.module.scss';

interface ConditionWarrantyChartProps {
  condition: ConditionBreakdown;
  warranty: WarrantyBreakdown;
}

export function ConditionWarrantyChart({
  condition,
  warranty,
}: ConditionWarrantyChartProps) {
  const { t } = useI18n();

  const chartData = [
    {
      name: t.analytics.newLabel,
      count: condition.newCount,
      color: '#7cb342',
    },
    {
      name: t.analytics.usedLabel,
      count: condition.usedCount,
      color: '#78909c',
    },
    {
      name: t.analytics.activeWarrantyLabel,
      count: warranty.activeCount,
      color: '#26a69a',
    },
    {
      name: t.analytics.expiredWarrantyLabel,
      count: warranty.expiredCount,
      color: '#ef5350',
    },
  ];

  return (
    <div className={styles['analytics-page__card']}>
      <div className={styles['analytics-page__card-header']}>
        <div>
          <h2 className={styles['analytics-page__card-title']}>
            {t.analytics.conditionWarrantyTitle}
          </h2>
          <p className={styles['analytics-page__card-subtitle']}>
            {t.analytics.conditionWarrantySubtitle}
          </p>
        </div>
      </div>

      <div className={styles['analytics-page__chart-body']}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4eaed" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#546e7a' }} />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: '#546e7a' }}
            />
            <Tooltip
              formatter={(value) => [
                `${Number(value ?? 0)}`,
                t.analytics.productsSeriesLabel,
              ]}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
