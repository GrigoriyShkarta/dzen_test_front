'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { EmptyState, ErrorState, Loader } from '@/components/ui';
import { useGetWarehousesQuery } from '@/features/warehouses/api/warehousesApi';
import { WarehouseListPanel } from '@/features/warehouses/components/WarehouseListPanel/WarehouseListPanel';
import { useI18n } from '@/lib/i18n';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import styles from './MapPageClient.module.scss';

const WarehousesLeafletMap = dynamic(
  () =>
    import(
      '@/features/warehouses/components/WarehousesLeafletMap/WarehousesLeafletMap'
    ).then((mod) => mod.WarehousesLeafletMap),
  { ssr: false, loading: () => <Loader /> },
);

export function MapPageClient() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useGetWarehousesQuery();
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(
    null,
  );

  if (isLoading) {
    return <Loader label={t.map.loading} />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        title={t.map.loadErrorTitle}
        message={t.map.loadErrorMessage}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <section className={styles['map-page']} aria-label={t.map.pageTitle}>
      <div className={pageHeaderStyles['page-header']}>
        <h1 className={pageHeaderStyles['page-header__title']}>
          {t.map.pageTitle}
        </h1>
      </div>

      {data.length === 0 ? (
        <EmptyState
          title={t.map.emptyTitle}
          description={t.map.emptyDescription}
        />
      ) : (
        <div className={styles['map-page__layout']}>
          <WarehouseListPanel
            warehouses={data}
            selectedWarehouseId={selectedWarehouseId}
            onSelect={setSelectedWarehouseId}
          />
          <WarehousesLeafletMap
            warehouses={data}
            selectedWarehouseId={selectedWarehouseId}
            onSelect={setSelectedWarehouseId}
          />
        </div>
      )}
    </section>
  );
}
