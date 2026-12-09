'use client';

import {
  Button,
  ChevronRightIcon,
  DateStack,
  ListIcon,
  PriceStack,
  TrashIcon,
} from '@/components/ui';
import type { OrderSummaryDto } from '@/features/orders/types/order.types';
import { cn, pluralizeProducts } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './OrderRow.module.scss';

interface OrderRowProps {
  order: OrderSummaryDto;
  compact: boolean;
  isSelected: boolean;
  onSelect: (id: number) => void;
  onRequestDelete: (order: OrderSummaryDto) => void;
}

export function OrderRow({
  order,
  compact,
  isSelected,
  onSelect,
  onRequestDelete,
}: OrderRowProps) {
  const { locale, t } = useI18n();
  const countLabel = pluralizeProducts(order.productsCount, locale);

  if (compact) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={`${t.orders.selectOrderAriaLabel} ${order.title}`}
        className={cn(
          styles['order-card'],
          styles['order-card--compact'],
          isSelected && styles['order-card--active'],
        )}
        onClick={() => onSelect(order.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(order.id);
          }
        }}
      >
        <div className={styles['order-card__count-wrap']}>
          <span className={styles['order-card__list-btn']} aria-hidden="true">
            <ListIcon size={16} />
          </span>
          <div className={styles['order-card__count-meta']}>
            <span className={styles['order-card__count-num']}>
              {order.productsCount}
            </span>
            <span className={styles['order-card__count-label']}>
              {countLabel}
            </span>
          </div>
        </div>

        <DateStack date={order.date} align="left" />

        {isSelected && (
          <span className={styles['order-card__chevron']} aria-hidden="true">
            <ChevronRightIcon size={16} />
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={styles['order-card']} data-testid={`order-row-${order.id}`}>
      <button
        type="button"
        className={styles['order-card__title-btn']}
        title={order.title}
        onClick={() => onSelect(order.id)}
      >
        {order.title}
      </button>

      <div className={styles['order-card__count-wrap']}>
        <button
          type="button"
          className={styles['order-card__list-btn']}
          aria-label={`${t.orders.openOrderAriaLabel} ${order.title}`}
          onClick={() => onSelect(order.id)}
        >
          <ListIcon size={16} />
        </button>
        <div className={styles['order-card__count-meta']}>
          <span className={styles['order-card__count-num']}>
            {order.productsCount}
          </span>
          <span className={styles['order-card__count-label']}>
            {countLabel}
          </span>
        </div>
      </div>

      <DateStack date={order.date} />

      <PriceStack prices={order.totals} />

      <Button
        variant="icon"
        aria-label={`${t.orders.deleteOrderAriaLabel} ${order.title}`}
        onClick={() => onRequestDelete(order)}
      >
        <TrashIcon size={16} />
      </Button>
    </div>
  );
}
