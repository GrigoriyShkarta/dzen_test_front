'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { EmptyState, ErrorState, Loader } from '@/components/ui';
import { useGetAnalyticsSummaryQuery } from '@/features/analytics/api/analyticsApi';
import { AnalyticsKpiGrid } from '@/features/analytics/components/AnalyticsKpiGrid/AnalyticsKpiGrid';
import type { AnalyticsCurrency } from '@/features/analytics/components/OrdersTimelineChart/OrdersTimelineChart';
import { useI18n } from '@/lib/i18n';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import styles from './AnalyticsPageClient.module.scss';

const OrdersTimelineChart = dynamic(
  () =>
    import(
      '@/features/analytics/components/OrdersTimelineChart/OrdersTimelineChart'
    ).then((mod) => mod.OrdersTimelineChart),
  { ssr: false, loading: () => <Loader /> },
);

const ProductsByTypeChart = dynamic(
  () =>
    import(
      '@/features/analytics/components/ProductsByTypeChart/ProductsByTypeChart'
    ).then((mod) => mod.ProductsByTypeChart),
  { ssr: false, loading: () => <Loader /> },
);

const ConditionWarrantyChart = dynamic(
  () =>
    import(
      '@/features/analytics/components/ConditionWarrantyChart/ConditionWarrantyChart'
    ).then((mod) => mod.ConditionWarrantyChart),
  { ssr: false, loading: () => <Loader /> },
);

export function AnalyticsPageClient() {
  const { t } = useI18n();
  const [currency, setCurrency] = useState<AnalyticsCurrency>('USD');
  const { data, isLoading, isError, refetch } = useGetAnalyticsSummaryQuery();

  if (isLoading) {
    return <Loader label={t.analytics.loading} />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        title={t.analytics.loadErrorTitle}
        message={t.analytics.loadErrorMessage}
        onRetry={() => void refetch()}
      />
    );
  }

  const isEmpty = data.ordersCount === 0 && data.productsCount === 0;

  return (
    <section
      className={styles['analytics-page']}
      aria-label={t.analytics.pageTitle}
    >
      <div className={pageHeaderStyles['page-header']}>
        <h1 className={pageHeaderStyles['page-header__title']}>
          {t.analytics.pageTitle}
        </h1>
      </div>

      {isEmpty ? (
        <EmptyState
          title={t.analytics.emptyTitle}
          description={t.analytics.emptyDescription}
        />
      ) : (
        <>
          <AnalyticsKpiGrid summary={data} />

          <div className={styles['analytics-page__charts-grid']}>
            <OrdersTimelineChart
              data={data.ordersByMonth}
              currency={currency}
              onCurrencyChange={setCurrency}
            />
            <ProductsByTypeChart data={data.productsByType} />
            <ConditionWarrantyChart
              condition={data.condition}
              warranty={data.warranty}
            />
          </div>
        </>
      )}
    </section>
  );
}
