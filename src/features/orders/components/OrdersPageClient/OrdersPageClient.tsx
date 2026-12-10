'use client';

import { useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Button,
  EmptyState,
  ErrorState,
  Loader,
  Pagination,
  PlusIcon,
} from '@/components/ui';
import { ordersApi, useGetOrdersQuery } from '@/features/orders/api/ordersApi';
import { OrderRow } from '@/features/orders/components/OrderRow/OrderRow';
import { OrdersModals } from '@/features/orders/components/OrdersModals/OrdersModals';
import { useCompactDetailsScroll } from '@/features/orders/hooks/useCompactDetailsScroll';
import { useOrdersModalsState } from '@/features/orders/hooks/useOrdersModalsState';
import type { OrderSummaryDto } from '@/features/orders/types/order.types';
import { cn } from '@/lib/helpers';
import { DEFAULT_PAGE_SIZE } from '@/lib/helpers/pagination';
import { usePaginationClamp } from '@/lib/helpers/usePaginationClamp';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearSelectedOrder,
  setOrdersPage,
  setOrdersPageSize,
  setSelectedOrderId,
} from '@/store/uiSlice';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import type { PaginatedResponse } from '@/types/common.types';
import styles from './OrdersPageClient.module.scss';

const OrderDetailsPanel = dynamic(
  () =>
    import('@/features/orders/components/OrderDetailsPanel/OrderDetailsPanel').then(
      (mod) => mod.OrderDetailsPanel,
    ),
  { loading: () => <Loader /> },
);

const DEFAULT_SSR_ORDERS_ARGS = {
  search: undefined,
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
};

interface OrdersPageClientProps {
  initialData?: PaginatedResponse<OrderSummaryDto>;
}

export function OrdersPageClient({ initialData }: OrdersPageClientProps = {}) {
  const { t } = useI18n();
  const dispatch = useAppDispatch();
  const selectedOrderId = useAppSelector((state) => state.ui.selectedOrderId);
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const ordersPage = useAppSelector((state) => state.ui.ordersPage);
  const ordersPageSize = useAppSelector((state) => state.ui.ordersPageSize);

  const canUseInitialData =
    !searchQuery && ordersPage === 1 && ordersPageSize === DEFAULT_PAGE_SIZE;

  const hasHydratedInitial = useAppSelector((state) => {
    if (!initialData || !ordersApi?.endpoints?.getOrders) return false;
    return Boolean(
      ordersApi.endpoints.getOrders.select(DEFAULT_SSR_ORDERS_ARGS)(state).data,
    );
  });
  const hydratedInitialRef = useRef(false);

  useEffect(() => {
    if (
      !initialData ||
      hydratedInitialRef.current ||
      !ordersApi?.util?.upsertQueryData
    ) {
      return;
    }
    hydratedInitialRef.current = true;
    dispatch(
      ordersApi.util.upsertQueryData(
        'getOrders',
        DEFAULT_SSR_ORDERS_ARGS,
        initialData,
      ),
    );
  }, [dispatch, initialData]);

  const {
    data: queriedOrdersData,
    isLoading: isQueryLoading,
    isFetching,
    isError,
    refetch,
  } = useGetOrdersQuery(
    {
      search: searchQuery || undefined,
      page: ordersPage,
      limit: ordersPageSize,
    },
    { skip: Boolean(initialData) && canUseInitialData && !hasHydratedInitial },
  );

  const ordersData =
    queriedOrdersData ?? (canUseInitialData ? initialData : undefined);
  const isLoading = isQueryLoading && !ordersData;

  const orders = Array.isArray(ordersData) ? ordersData : ordersData?.items;
  const totalOrders = Array.isArray(ordersData)
    ? ordersData.length
    : (ordersData?.total ?? 0);

  const handleClampPage = useCallback(
    (page: number) => {
      dispatch(setOrdersPage(page));
    },
    [dispatch],
  );

  usePaginationClamp({
    page: ordersPage,
    pageSize: ordersPageSize,
    totalItems: totalOrders,
    isReady: !isLoading && !isFetching && Boolean(ordersData),
    onClampPage: handleClampPage,
  });

  const { detailsPanelRef, scrollToDetailsOnCompactViewport, scheduleScroll } =
    useCompactDetailsScroll(selectedOrderId);

  const modals = useOrdersModalsState(selectedOrderId);

  const handleSelectOrder = (id: number) => {
    if (id === selectedOrderId) {
      scrollToDetailsOnCompactViewport();
      return;
    }

    scheduleScroll();
    dispatch(setSelectedOrderId(id));
  };

  const handleCloseDetails = () => {
    dispatch(clearSelectedOrder());
  };

  const hasSelection = selectedOrderId !== null;

  return (
    <div>
      <div className={pageHeaderStyles['page-header']}>
        <Button
          variant="circle-add"
          aria-label={t.orders.createOrderAriaLabel}
          onClick={modals.openCreateOrder}
        >
          <PlusIcon size={16} />
        </Button>
        <h1 className={pageHeaderStyles['page-header__title']}>
          {t.orders.pageTitle} / {totalOrders}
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
                  onRequestDelete={modals.requestDeleteOrder}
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
                onAddProduct={modals.openCreateProduct}
                onRequestDeleteProduct={modals.requestDeleteProduct}
              />
            </div>
          )}
        </div>
      )}

      <OrdersModals
        selectedOrderId={selectedOrderId}
        orderToDelete={modals.orderToDelete}
        orderToDeleteDetail={modals.orderToDeleteDetail}
        productToDelete={modals.productToDelete}
        deleteError={modals.deleteError}
        isDeletingOrder={modals.isDeletingOrder}
        isDeletingProduct={modals.isDeletingProduct}
        isCreateOrderOpen={modals.isCreateOrderOpen}
        isCreateProductOpen={modals.isCreateProductOpen}
        onCancelDeleteOrder={modals.cancelDeleteOrder}
        onConfirmDeleteOrder={() => void modals.confirmDeleteOrder()}
        onCancelDeleteProduct={modals.cancelDeleteProduct}
        onConfirmDeleteProduct={() => void modals.confirmDeleteProduct()}
        onCloseCreateOrder={modals.closeCreateOrder}
        onCloseCreateProduct={modals.closeCreateProduct}
      />
    </div>
  );
}
