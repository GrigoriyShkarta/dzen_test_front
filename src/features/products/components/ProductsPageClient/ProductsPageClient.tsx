'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  EmptyState,
  ErrorState,
  Loader,
  Pagination,
  ProductThumb,
  Select,
} from '@/components/ui';
import {
  useDeleteProductMutation,
  useGetProductsQuery,
  useGetProductTypesQuery,
} from '@/features/products/api/productsApi';
import { ProductRow } from '@/features/products/components/ProductRow/ProductRow';
import { useInventorySummary } from '@/features/products/hooks/useInventorySummary';
import type { PaginatedResponse } from '@/features/orders/types/order.types';
import type {
  ProductDto,
  ProductTypesDto,
} from '@/features/products/types/product.types';
import { formatCurrencyAmount } from '@/lib/currency-format';
import {
  cn,
  formatSerialNumber,
  getPaginationBounds,
  getProductDotVariant,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setProductsPage,
  setProductsPageSize,
  setProductSpecificationFilter,
  setProductTypeFilter,
  setSelectedOrderId,
} from '@/store/uiSlice';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import styles from './ProductsPageClient.module.scss';

const ConfirmDeleteModal = dynamic(() =>
  import('@/components/ui/modal/ConfirmDeleteModal').then(
    (mod) => mod.ConfirmDeleteModal,
  ),
);

interface ProductsPageClientProps {
  initialProductsData?: PaginatedResponse<ProductDto>;
  initialTypesData?: ProductTypesDto;
}

export function ProductsPageClient({
  initialProductsData,
  initialTypesData,
}: ProductsPageClientProps = {}) {
  const { t } = useI18n();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const productTypeFilter = useAppSelector(
    (state) => state.ui.productTypeFilter,
  );
  const productSpecificationFilter = useAppSelector(
    (state) => state.ui.productSpecificationFilter,
  );
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const productsPage = useAppSelector((state) => state.ui.productsPage);
  const productsPageSize = useAppSelector(
    (state) => state.ui.productsPageSize,
  );

  const { data: queriedTypesData } = useGetProductTypesQuery();
  const typesData = queriedTypesData ?? initialTypesData;
  const {
    data: queriedProductsData,
    isLoading: isQueryLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProductsQuery({
    type: productTypeFilter || undefined,
    specification: productSpecificationFilter || undefined,
    search: searchQuery || undefined,
    page: productsPage,
    limit: productsPageSize,
  });

  const canUseInitialData =
    !productTypeFilter &&
    !productSpecificationFilter &&
    !searchQuery &&
    productsPage === 1;
  const productsData =
    queriedProductsData ??
    (canUseInitialData ? initialProductsData : undefined);
  const isLoading = isQueryLoading && !productsData;

  const products = Array.isArray(productsData)
    ? productsData
    : productsData?.items;
  const totalProducts = Array.isArray(productsData)
    ? productsData.length
    : (productsData?.total ?? 0);

  useEffect(() => {
    if (isLoading || isFetching || !productsData) return;
    const { totalPages } = getPaginationBounds(
      productsPage,
      productsPageSize,
      totalProducts,
    );
    if (productsPage > totalPages) {
      dispatch(setProductsPage(totalPages));
    }
  }, [
    productsData,
    isLoading,
    isFetching,
    productsPage,
    productsPageSize,
    totalProducts,
    dispatch,
  ]);

  const [deleteProduct, { isLoading: isDeleting }] =
    useDeleteProductMutation();
  const [productToDelete, setProductToDelete] = useState<ProductDto | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const typeOptions = [
    { value: '', label: t.products.allTypesOption },
    ...(typesData?.types ?? []).map((type) => ({
      value: type,
      label: type,
    })),
  ];

  const specificationOptions = [
    { value: '', label: t.products.allSpecificationsOption },
    ...(typesData?.specifications ?? []).map((spec) => ({
      value: spec,
      label: spec,
    })),
  ];

  const productCount = totalProducts;
  const inventorySummary = useInventorySummary(products);
  const summaryTooltip = inventorySummary
    ? `∑ ${formatCurrencyAmount(inventorySummary.totalUsd, 'USD')} / ${formatCurrencyAmount(inventorySummary.totalUah, 'UAH')} • ${t.products.conditionNew}: ${inventorySummary.newCount}, ${t.products.conditionUsed}: ${inventorySummary.usedCount}`
    : undefined;

  const handleNavigateToOrder = (orderId: number) => {
    dispatch(setSelectedOrderId(orderId));
    router.push('/orders');
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete || isDeleting) return;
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

  return (
    <div>
      <div className={pageHeaderStyles['page-header']}>
        <h1
          className={pageHeaderStyles['page-header__title']}
          title={summaryTooltip}
          data-wasm-engine={inventorySummary?.engine}
        >
          {t.products.pageTitle} / {productCount}
        </h1>

        <Select
          id="product-type-filter"
          label={t.products.typeFilterLabel}
          inline
          selectSize="sm"
          wrapperClassName={pageHeaderStyles['page-header__filter']}
          selectClassName={pageHeaderStyles['page-header__filter-select']}
          options={typeOptions}
          value={productTypeFilter}
          onChange={(event) =>
            dispatch(setProductTypeFilter(event.target.value))
          }
        />

        <Select
          id="product-specification-filter"
          label={t.products.specificationFilterLabel}
          inline
          selectSize="sm"
          wrapperClassName={pageHeaderStyles['page-header__filter']}
          selectClassName={pageHeaderStyles['page-header__filter-select']}
          options={specificationOptions}
          value={productSpecificationFilter}
          onChange={(event) =>
            dispatch(setProductSpecificationFilter(event.target.value))
          }
        />
      </div>

      {isLoading && <Loader label={t.products.loading} />}

      {isError && (
        <ErrorState
          title={t.products.loadErrorTitle}
          message={t.products.loadErrorMessage}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && products && totalProducts === 0 && (
        <EmptyState
          title={t.products.emptyTitle}
          description={
            productTypeFilter || productSpecificationFilter || searchQuery
              ? t.products.emptyFilteredDescription
              : t.products.emptyDefaultDescription
          }
        />
      )}

      {!isLoading && !isError && products && products.length > 0 && (
        <>
          <div className={styles['products-page__table-wrap']}>
            <div
              className={cn(
                styles['products-page__list'],
                isFetching && styles['products-page__list--fetching'],
              )}
            >
              {products.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  onNavigateToOrder={handleNavigateToOrder}
                  onRequestDelete={(target) => {
                    setDeleteError(null);
                    setProductToDelete(target);
                  }}
                />
              ))}
            </div>
          </div>

          <Pagination
            currentPage={productsPage}
            pageSize={productsPageSize}
            totalItems={totalProducts}
            disabled={isFetching}
            onPageChange={(page) => dispatch(setProductsPage(page))}
            onPageSizeChange={(size) => dispatch(setProductsPageSize(size))}
          />
        </>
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
          isDeleting={isDeleting}
          errorMessage={deleteError}
          onCancel={() => {
            setDeleteError(null);
            setProductToDelete(null);
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </div>
  );
}
