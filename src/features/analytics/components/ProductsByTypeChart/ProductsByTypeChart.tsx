'use client';

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { ProductsByTypeItem } from '@/features/analytics/types/analytics.types';
import { useI18n } from '@/lib/i18n';
import styles from '../AnalyticsPageClient/AnalyticsPageClient.module.scss';

const CHART_COLORS = [
  '#7cb342',
  '#2c3e50',
  '#26a69a',
  '#ffa726',
  '#5c6bc0',
  '#ec407a',
  '#78909c',
];

interface ProductsByTypeChartProps {
  data: ProductsByTypeItem[];
}

export function ProductsByTypeChart({ data }: ProductsByTypeChartProps) {
  const { t } = useI18n();

  return (
    <div className={styles['analytics-page__card']}>
      <div className={styles['analytics-page__card-header']}>
        <div>
          <h2 className={styles['analytics-page__card-title']}>
            {t.analytics.productsByTypeTitle}
          </h2>
          <p className={styles['analytics-page__card-subtitle']}>
            {t.analytics.productsByTypeSubtitle}
          </p>
        </div>
      </div>

      <div className={styles['analytics-page__chart-body']}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="type"
              cx="50%"
              cy="46%"
              innerRadius={58}
              outerRadius={94}
              paddingAngle={3}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.type}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [
                `${Number(value ?? 0)}`,
                t.analytics.productsSeriesLabel,
              ]}
            />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
