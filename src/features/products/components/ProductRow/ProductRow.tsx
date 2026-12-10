'use client';

import {
  Button,
  DateStack,
  PriceStack,
  ProductThumb,
  StatusDot,
  TrashIcon,
} from '@/components/ui';
import type { ProductDto } from '@/features/products/types/product.types';
import {
  formatGuaranteeDate,
  formatGuaranteeReadable,
} from '@/lib/format/date-format';
import {
  formatSerialNumber,
  getProductConditionLabel,
  getProductDotVariant,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './ProductRow.module.scss';

interface ProductRowProps {
  product: ProductDto;
  onNavigateToOrder: (orderId: number) => void;
  onRequestDelete: (product: ProductDto) => void;
}

export function ProductRow({
  product,
  onNavigateToOrder,
  onRequestDelete,
}: ProductRowProps) {
  const { locale, t } = useI18n();

  return (
    <div
      className={styles['product-row']}
      data-testid={`product-row-${product.id}`}
    >
      <StatusDot variant={getProductDotVariant(product.isNew)} />

      <div className={styles['product-row__thumb']}>
        <ProductThumb
          photo={product.photo}
          type={product.type}
          title={product.title}
        />
      </div>

      <div className={styles['product-row__identity']}>
        <div className={styles['product-row__title']} title={product.title}>
          {product.title}
        </div>
        <div
          className={styles['product-row__serial']}
          title={formatSerialNumber(product.serialNumber)}
        >
          {formatSerialNumber(product.serialNumber)}
        </div>
      </div>

      <div className={styles['product-row__type-wrap']}>
        <div className={styles['product-row__type']} title={product.type}>
          {product.type}
        </div>
        <div
          className={styles['product-row__spec']}
          title={product.specification}
        >
          {product.specification}
        </div>
      </div>

      <div className={styles['product-row__guarantee']}>
        <div>
          <span className={styles['product-row__guarantee-prefix']}>
            {t.products.guaranteeFrom}
          </span>
          <span>{formatGuaranteeDate(product.guarantee.start)}</span>
        </div>
        <div>
          <span className={styles['product-row__guarantee-prefix']}>
            {t.products.guaranteeTo}
          </span>
          <span>{formatGuaranteeDate(product.guarantee.end)}</span>
        </div>
        <div className={styles['product-row__guarantee-alt']}>
          {formatGuaranteeReadable(product.guarantee.start, locale)} —{' '}
          {formatGuaranteeReadable(product.guarantee.end, locale)}
        </div>
      </div>

      <div className={styles['product-row__condition']}>
        {getProductConditionLabel(product.isNew, locale)}
      </div>

      <PriceStack prices={product.price} />

      <button
        type="button"
        className={styles['product-row__order-link']}
        title={
          product.orderTitle ||
          `${t.products.orderFallbackPrefix} #${product.orderId}`
        }
        onClick={() => onNavigateToOrder(product.orderId)}
      >
        {product.orderTitle ||
          `${t.products.orderFallbackPrefix} #${product.orderId}`}
      </button>

      <DateStack date={product.date} />

      <Button
        variant="icon"
        aria-label={`${t.products.deleteProductAriaLabel} ${product.title}`}
        onClick={() => onRequestDelete(product)}
      >
        <TrashIcon size={15} />
      </Button>
    </div>
  );
}
