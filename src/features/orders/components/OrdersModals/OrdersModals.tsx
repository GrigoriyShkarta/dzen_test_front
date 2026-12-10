'use client';

import dynamic from 'next/dynamic';
import { ListIcon, ProductThumb } from '@/components/ui';
import type {
  OrderDetailDto,
  OrderSummaryDto,
} from '@/features/orders/types/order.types';
import type { ProductDto } from '@/features/products/types/product.types';
import { formatLongSlashDate } from '@/lib/format/date-format';
import {
  formatSerialNumber,
  getProductDotVariant,
  pluralizeProducts,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';

const ConfirmDeleteModal = dynamic(() =>
  import('@/components/ui/modal/ConfirmDeleteModal').then(
    (mod) => mod.ConfirmDeleteModal,
  ),
);

const CreateOrderModal = dynamic(() =>
  import('@/features/orders/components/Modal/CreateOrderModal').then(
    (mod) => mod.CreateOrderModal,
  ),
);

const CreateProductModal = dynamic(() =>
  import('@/features/orders/components/Modal/CreateProductModal').then(
    (mod) => mod.CreateProductModal,
  ),
);

interface OrdersModalsProps {
  selectedOrderId: number | null;
  orderToDelete: OrderSummaryDto | null;
  orderToDeleteDetail: OrderDetailDto | undefined;
  productToDelete: ProductDto | null;
  deleteError: string | null;
  isDeletingOrder: boolean;
  isDeletingProduct: boolean;
  isCreateOrderOpen: boolean;
  isCreateProductOpen: boolean;
  onCancelDeleteOrder: () => void;
  onConfirmDeleteOrder: () => void;
  onCancelDeleteProduct: () => void;
  onConfirmDeleteProduct: () => void;
  onCloseCreateOrder: () => void;
  onCloseCreateProduct: () => void;
}

export function OrdersModals({
  selectedOrderId,
  orderToDelete,
  orderToDeleteDetail,
  productToDelete,
  deleteError,
  isDeletingOrder,
  isDeletingProduct,
  isCreateOrderOpen,
  isCreateProductOpen,
  onCancelDeleteOrder,
  onConfirmDeleteOrder,
  onCancelDeleteProduct,
  onConfirmDeleteProduct,
  onCloseCreateOrder,
  onCloseCreateProduct,
}: OrdersModalsProps) {
  const { locale, t } = useI18n();

  return (
    <>
      {orderToDelete !== null && (
        <ConfirmDeleteModal
          isOpen
          title={t.orders.deleteOrderConfirmTitle}
          items={
            orderToDeleteDetail &&
            orderToDeleteDetail.id === orderToDelete.id &&
            orderToDeleteDetail.products.length > 0
              ? orderToDeleteDetail.products.map((product) => ({
                  id: product.id,
                  title: product.title,
                  subtitle: formatSerialNumber(product.serialNumber),
                  statusVariant: getProductDotVariant(product.isNew),
                  thumbnail: (
                    <ProductThumb
                      photo={product.photo}
                      type={product.type}
                      title={product.title}
                    />
                  ),
                }))
              : [
                  {
                    id: orderToDelete.id,
                    title: orderToDelete.title,
                    subtitle: `${orderToDelete.productsCount} ${pluralizeProducts(orderToDelete.productsCount, locale)} • ${formatLongSlashDate(orderToDelete.date, locale)}`,
                    statusVariant: 'new',
                    thumbnail: <ListIcon size={22} />,
                  },
                ]
          }
          isDeleting={isDeletingOrder}
          errorMessage={deleteError}
          onCancel={onCancelDeleteOrder}
          onConfirm={onConfirmDeleteOrder}
        />
      )}

      {productToDelete !== null && (
        <ConfirmDeleteModal
          isOpen
          title={t.products.deleteProductConfirmTitle}
          itemTitle={productToDelete.title}
          itemSubtitle={formatSerialNumber(productToDelete.serialNumber)}
          statusVariant={getProductDotVariant(productToDelete.isNew)}
          thumbnail={
            <ProductThumb
              photo={productToDelete.photo}
              type={productToDelete.type}
              title={productToDelete.title}
            />
          }
          isDeleting={isDeletingProduct}
          errorMessage={deleteError}
          onCancel={onCancelDeleteProduct}
          onConfirm={onConfirmDeleteProduct}
        />
      )}

      {isCreateOrderOpen && (
        <CreateOrderModal isOpen onClose={onCloseCreateOrder} />
      )}

      {isCreateProductOpen && (
        <CreateProductModal
          isOpen
          orderId={selectedOrderId}
          onClose={onCloseCreateProduct}
        />
      )}
    </>
  );
}
