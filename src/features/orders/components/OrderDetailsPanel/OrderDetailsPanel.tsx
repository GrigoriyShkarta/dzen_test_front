'use client';

import { useEffect } from 'react';
import {
  Button,
  CloseIcon,
  ErrorState,
  Loader,
  PlusIcon,
  ProductThumb,
  StatusDot,
  TrashIcon,
} from '@/components/ui';
import { useGetOrderByIdQuery } from '@/features/orders/api/ordersApi';
import type { ProductDto } from '@/features/products/types/product.types';
import {
  cn,
  formatSerialNumber,
  getProductDotVariant,
  getProductStatusLabel,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './OrderDetailsPanel.module.scss';

interface OrderDetailsPanelProps {
  orderId: number;
  onClose: () => void;
  onAddProduct: () => void;
  onRequestDeleteProduct: (product: ProductDto) => void;
}

export function OrderDetailsPanel({
  orderId,
  onClose,
  onAddProduct,
  onRequestDeleteProduct,
}: OrderDetailsPanelProps) {
  const { locale, t } = useI18n();
  const { data: order, isLoading, isError, error, refetch } =
    useGetOrderByIdQuery(orderId);

  useEffect(() => {
    if (
      isError &&
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error as { status?: number }).status === 404
    ) {
      onClose();
    }
  }, [isError, error, onClose]);

  return (
    <section
      className={styles['order-details']}
      aria-label={t.orderDetails.ariaLabel}
      data-testid="order-details-panel"
    >
      <button
        type="button"
        className={styles['order-details__close']}
        aria-label={t.orderDetails.closeAriaLabel}
        onClick={onClose}
      >
        <CloseIcon size={15} />
      </button>

      {isLoading && <Loader label={t.orderDetails.loading} />}

      {isError && (
        <div className="px-4 pb-3">
          <ErrorState
            title={t.orderDetails.loadErrorTitle}
            message={t.orderDetails.loadErrorMessage}
            onRetry={() => void refetch()}
          />
        </div>
      )}

      {order && !isLoading && !isError && (
        <>
          <div className={styles['order-details__header']}>
            <h2 className={styles['order-details__title']}>{order.title}</h2>
            {order.description?.trim() && (
              <p className={styles['order-details__description']}>
                {order.description}
              </p>
            )}
            <Button
              variant="link-action"
              leftIcon={
                <span
                  className={styles['order-details__add-icon']}
                  aria-hidden="true"
                >
                  <PlusIcon size={13} />
                </span>
              }
              onClick={onAddProduct}
            >
              <span>{t.orderDetails.addProduct}</span>
            </Button>
          </div>

          {order.products.length === 0 ? (
            <div className={styles['order-details__empty']}>
              {t.orderDetails.empty}
            </div>
          ) : (
            <div className={styles['order-details__items']}>
              {order.products.map((product) => (
                <div key={product.id} className={styles['order-details__item']}>
                  <StatusDot variant={getProductDotVariant(product.isNew)} />

                  <div className={styles['order-details__item-thumb']}>
                    <ProductThumb
                      photo={product.photo}
                      type={product.type}
                      title={product.title}
                    />
                  </div>

                  <div className={styles['order-details__item-info']}>
                    <div
                      className={styles['order-details__item-title']}
                      title={product.title}
                    >
                      {product.title}
                    </div>
                    <div
                      className={styles['order-details__item-serial']}
                      title={formatSerialNumber(product.serialNumber)}
                    >
                      {formatSerialNumber(product.serialNumber)}
                    </div>
                  </div>

                  <span
                    className={cn(
                      styles['order-details__item-status'],
                      product.isNew
                        ? styles['order-details__item-status--available']
                        : styles['order-details__item-status--repair'],
                    )}
                  >
                    {getProductStatusLabel(product.isNew, locale)}
                  </span>

                  <Button
                    variant="icon"
                    aria-label={`${t.products.deleteProductAriaLabel} ${product.title}`}
                    onClick={() => onRequestDeleteProduct(product)}
                  >
                    <TrashIcon size={15} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
