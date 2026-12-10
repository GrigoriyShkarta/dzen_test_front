'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Button,
  EmptyState,
  ErrorState,
  ListIcon,
  Loader,
  Pagination,
  PlusIcon,
  ProductThumb,
} from '@/components/ui';
import {
  useDeleteOrderMutation,
  useGetOrderByIdQuery,
  useGetOrdersQuery,
} from '@/features/orders/api/ordersApi';
import { OrderRow } from '@/features/orders/components/OrderRow/OrderRow';
import type {
  OrderSummaryDto,
  PaginatedResponse,
} from '@/features/orders/types/order.types';
import { useDeleteProductMutation } from '@/features/products/api/productsApi';
import type { ProductDto } from '@/features/products/types/product.types';
import { formatLongSlashDate } from '@/lib/date-format';
import {
  cn,
  formatSerialNumber,
  getPaginationBounds,
  getProductDotVariant,
  pluralizeProducts,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearSelectedOrder,
  setOrdersPage,
  setOrdersPageSize,
  setSelectedOrderId,
} from '@/store/uiSlice';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import styles from './OrdersPageClient.module.scss';

const OrderDetailsPanel = dynamic(
  () =>
    import('@/features/orders/components/OrderDetailsPanel/OrderDetailsPanel').then(
      (mod) => mod.OrderDetailsPanel,
    ),
  { loading: () => <Loader /> },
);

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

interface OrdersPageClientProps {
  initialData?: PaginatedResponse<OrderSummaryDto>;
}

export function OrdersPageClient({ initialData }: OrdersPageClientProps = {}) {
  const { locale, t } = useI18n();
  const dispatch = useAppDispatch();
  const selectedOrderId = useAppSelector((state) => state.ui.selectedOrderId);
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const ordersPage = useAppSelector((state) => state.ui.ordersPage);
  const ordersPageSize = useAppSelector((state) => state.ui.ordersPageSize);

  const {
    data: queriedOrdersData,
    isLoading: isQueryLoading,
    isFetching,
    isError,
    refetch,
  } = useGetOrdersQuery({
    search: searchQuery || undefined,
    page: ordersPage,
    limit: ordersPageSize,
  });

  const canUseInitialData = !searchQuery && ordersPage === 1;
  const ordersData =
    queriedOrdersData ?? (canUseInitialData ? initialData : undefined);
  const isLoading = isQueryLoading && !ordersData;

  const orders = Array.isArray(ordersData) ? ordersData : ordersData?.items;
  const totalOrders = Array.isArray(ordersData)
    ? ordersData.length
    : (ordersData?.total ?? 0);

  const [deleteOrder, { isLoading: isDeletingOrder }] =
    useDeleteOrderMutation();
  const [deleteProduct, { isLoading: isDeletingProduct }] =
    useDeleteProductMutation();

  const [orderToDelete, setOrderToDelete] = useState<OrderSummaryDto | null>(
    null,
  );
  const [productToDelete, setProductToDelete] = useState<ProductDto | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isCreateProductOpen, setIsCreateProductOpen] = useState(false);
  const detailsPanelRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  const scrollToDetailsOnCompactViewport = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(max-width: 1199.98px)').matches
    ) {
      return;
    }

    const element = detailsPanelRef.current;
    if (!element || typeof element.scrollIntoView !== 'function') {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    element.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const { data: orderToDeleteDetail } = useGetOrderByIdQuery(
    orderToDelete?.id ?? 0,
    { skip: orderToDelete === null },
  );

  // Clamp current page if deleting items reduced totalPages below ordersPage
  useEffect(() => {
    if (isLoading || isFetching || !ordersData) return;
    const { totalPages } = getPaginationBounds(
      ordersPage,
      ordersPageSize,
      totalOrders,
    );
    if (ordersPage > totalPages) {
      dispatch(setOrdersPage(totalPages));
    }
  }, [
    ordersData,
    isLoading,
    isFetching,
    ordersPage,
    ordersPageSize,
    totalOrders,
    dispatch,
  ]);

  useEffect(() => {
    if (!pendingScrollRef.current || selectedOrderId === null) return;
    pendingScrollRef.current = false;
    scrollToDetailsOnCompactViewport();
  }, [selectedOrderId, scrollToDetailsOnCompactViewport]);

  const handleSelectOrder = (id: number) => {
    if (id === selectedOrderId) {
      scrollToDetailsOnCompactViewport();
      return;
    }

    pendingScrollRef.current = true;
    dispatch(setSelectedOrderId(id));
  };

  const handleCloseDetails = () => {
    dispatch(clearSelectedOrder());
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete || isDeletingOrder) return;
    setDeleteError(null);

    try {
      await deleteOrder(orderToDelete.id).unwrap();
      if (selectedOrderId === orderToDelete.id) {
        dispatch(clearSelectedOrder());
      }
      setOrderToDelete(null);
    } catch {
      setDeleteError(t.orders.deleteOrderError);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete || isDeletingProduct) return;
    setDeleteError(null);

    try {
      await deleteProduct({
        id: productToDelete.id,
        orderId: productToDelete.orderId,
      }).unwrap();
      setProductToDelete(null);
    } catch {
      setDeleteError(t.products.deleteProductError);
    }
  };

  const orderCount = totalOrders;
  const hasSelection = selectedOrderId !== null;

  return (
    <div>
      <div className={pageHeaderStyles['page-header']}>
        <Button
          variant="circle-add"
          aria-label={t.orders.createOrderAriaLabel}
          onClick={() => setIsCreateOrderOpen(true)}
        >
          <PlusIcon size={16} />
        </Button>
        <h1 className={pageHeaderStyles['page-header__title']}>
          {t.orders.pageTitle} / {orderCount}
        </h1>
      </div>

      {isLoading && <Loader label={t.orders.loading} />}

      {isError && (
        <ErrorState
          title={t.orders.loadErrorTitle}
          message={t.orders.loadErrorMessage}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && orders && totalOrders === 0 && (
        <EmptyState
          title={t.orders.emptyTitle}
          description={
            searchQuery
              ? t.orders.emptySearchDescription
              : t.orders.emptyDefaultDescription
          }
        />
      )}

      {!isLoading && !isError && orders && orders.length > 0 && (
        <div
          className={
            hasSelection
              ? styles['orders-page__split']
              : styles['orders-page__column']
          }
        >
          <div className={styles['orders-page__column']}>
            <div
              className={cn(
                styles['orders-page__list'],
                isFetching && styles['orders-page__list--fetching'],
              )}
            >
              {orders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  compact={hasSelection}
                  isSelected={order.id === selectedOrderId}
                  onSelect={handleSelectOrder}
                  onRequestDelete={(target) => {
                    setDeleteError(null);
                    setOrderToDelete(target);
                  }}
                />
              ))}
            </div>

            <Pagination
              currentPage={ordersPage}
              pageSize={ordersPageSize}
              totalItems={totalOrders}
              compact={hasSelection}
              disabled={isFetching}
              onPageChange={(page) => dispatch(setOrdersPage(page))}
              onPageSizeChange={(size) => dispatch(setOrdersPageSize(size))}
            />
          </div>

          {selectedOrderId !== null && (
            <div
              ref={detailsPanelRef}
              className={styles['orders-page__details']}
            >
              <OrderDetailsPanel
                orderId={selectedOrderId}
                onClose={handleCloseDetails}
                onAddProduct={() => setIsCreateProductOpen(true)}
                onRequestDeleteProduct={(product) => {
                  setDeleteError(null);
                  setProductToDelete(product);
                }}
              />
            </div>
          )}
        </div>
      )}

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
          onCancel={() => {
            setDeleteError(null);
            setOrderToDelete(null);
          }}
          onConfirm={() => void handleConfirmDeleteOrder()}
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
          onCancel={() => {
            setDeleteError(null);
            setProductToDelete(null);
          }}
          onConfirm={() => void handleConfirmDeleteProduct()}
        />
      )}

      {isCreateOrderOpen && (
        <CreateOrderModal
          isOpen
          onClose={() => setIsCreateOrderOpen(false)}
        />
      )}

      {isCreateProductOpen && (
        <CreateProductModal
          isOpen
          orderId={selectedOrderId}
          onClose={() => setIsCreateProductOpen(false)}
        />
      )}
    </div>
  );
}
