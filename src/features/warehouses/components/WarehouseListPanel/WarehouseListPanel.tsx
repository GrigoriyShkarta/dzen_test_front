'use client';

import type { WarehouseDto } from '@/features/warehouses/types/warehouse.types';
import { formatCurrencyAmount } from '@/lib/format/currency-format';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from '../MapPageClient/MapPageClient.module.scss';

interface WarehouseListPanelProps {
  warehouses: WarehouseDto[];
  selectedWarehouseId: number | null;
  onSelect: (warehouseId: number) => void;
}

export function WarehouseListPanel({
  warehouses,
  selectedWarehouseId,
  onSelect,
}: WarehouseListPanelProps) {
  const { t } = useI18n();

  return (
    <aside
      className={styles['map-page__list-card']}
      aria-label={t.map.listTitle}
    >
      <h2 className={styles['map-page__list-title']}>
        {t.map.listTitle} ({warehouses.length})
      </h2>

      <ul className={styles['map-page__list']}>
        {warehouses.map((warehouse) => {
          const isSelected = warehouse.id === selectedWarehouseId;
          const totalText = `${formatCurrencyAmount(warehouse.totals.usd, 'USD')} — ${formatCurrencyAmount(warehouse.totals.uah, 'UAH')}`;

          return (
            <li key={warehouse.id}>
              <button
                type="button"
                className={cn(
                  styles['map-page__item'],
                  isSelected && styles['map-page__item--active'],
                )}
                aria-pressed={isSelected}
                onClick={() => onSelect(warehouse.id)}
              >
                <span className={styles['map-page__item-name']}>
                  {warehouse.name}
                </span>
                <span className={styles['map-page__item-address']}>
                  {warehouse.city}, {warehouse.address}
                </span>
                <div className={styles['map-page__item-stats']}>
                  <span>
                    {t.map.ordersLabel}: <strong>{warehouse.ordersCount}</strong>
                  </span>
                  <span>
                    {t.map.productsLabel}:{' '}
                    <strong>{warehouse.productsCount}</strong>
                  </span>
                </div>
                <span className={styles['map-page__item-total']}>
                  {totalText}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
