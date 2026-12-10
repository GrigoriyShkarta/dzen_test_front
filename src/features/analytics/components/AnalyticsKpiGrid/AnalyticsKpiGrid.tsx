'use client';

import type { AnalyticsSummaryDto } from '@/features/analytics/types/analytics.types';
import { formatCurrencyAmount } from '@/lib/format/currency-format';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from '../AnalyticsPageClient/AnalyticsPageClient.module.scss';

interface AnalyticsKpiGridProps {
  summary: AnalyticsSummaryDto;
}

export function AnalyticsKpiGrid({ summary }: AnalyticsKpiGridProps) {
  const { t } = useI18n();

  const combinedTotal = `${formatCurrencyAmount(summary.totals.usd, 'USD')} — ${formatCurrencyAmount(summary.totals.uah, 'UAH')}`;

  const items = [
    {
      label: t.analytics.kpiOrders,
      value: String(summary.ordersCount),
      accent: false,
    },
    {
      label: t.analytics.kpiProducts,
      value: String(summary.productsCount),
      accent: false,
    },
    {
      label: t.analytics.kpiTotalValue,
      value: combinedTotal,
      accent: true,
    },
  ];

  return (
    <div className={styles['analytics-page__kpi-grid']}>
      {items.map((item) => (
        <div key={item.label} className={styles['analytics-page__kpi-card']}>
          <span className={styles['analytics-page__kpi-label']}>
            {item.label}
          </span>
          <span
            className={cn(
              styles['analytics-page__kpi-value'],
              item.accent && styles['analytics-page__kpi-value--accent'],
            )}
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
