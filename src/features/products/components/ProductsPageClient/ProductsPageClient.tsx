'use client';

import { useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  EmptyState,
  ErrorState,
  Loader,
  Pagination,
  ProductThumb,
} from '@/components/ui';
import {
  productsApi,
  useGetProductsQuery,
  useGetProductTypesQuery,
} from '@/features/products/api/productsApi';
import { ProductRow } from '@/features/products/components/ProductRow/ProductRow';
import { ProductsToolbar } from '@/features/products/components/ProductsToolbar/ProductsToolbar';
import { useInventorySummary } from '@/features/products/hooks/useInventorySummary';
import { useProductDeletion } from '@/features/products/hooks/useProductDeletion';
import type {
  ProductDto,
  ProductTypesDto,
} from '@/features/products/types/product.types';
import {
  cn,
  formatSerialNumber,
  getProductDotVariant,
} from '@/lib/helpers';
import { DEFAULT_PAGE_SIZE } from '@/lib/helpers/pagination';
import { usePaginationClamp } from '@/lib/helpers/usePaginationClamp';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setProductsPage,
  setProductsPageSize,
  setProductSpecificationFilter,
  setProductTypeFilter,
  setSelectedOrderId,
} from '@/store/uiSlice';
import type { PaginatedResponse } from '@/types/common.types';
import styles from './ProductsPageClient.module.scss';

const ConfirmDeleteModal = dynamic(() =>
  import('@/components/ui/modal/ConfirmDeleteModal').then(
    (mod) => mod.ConfirmDeleteModal,
  ),
);

const DEFAULT_SSR_PRODUCTS_ARGS = {
  type: undefined,
  specification: undefined,
  search: undefined,
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
};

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

  const canUseInitialData =
    !productTypeFilter &&
    !productSpecificationFilter &&
    !searchQuery &&
    productsPage === 1 &&
    productsPageSize === DEFAULT_PAGE_SIZE;

  const hasHydratedProducts = useAppSelector((state) => {
    if (!initialProductsData || !productsApi?.endpoints?.getProducts) {
      return false;
    }
    return Boolean(
      productsApi.endpoints.getProducts.select(DEFAULT_SSR_PRODUCTS_ARGS)(state)
        .data,
    );
  });
  const hasHydratedTypes = useAppSelector((state) => {
    if (!initialTypesData || !productsApi?.endpoints?.getProductTypes) {
      return false;
    }
    return Boolean(
      productsApi.endpoints.getProductTypes.select(undefined)(state).data,
    );
  });
  const hydratedProductsRef = useRef(false);
  const hydratedTypesRef = useRef(false);

  useEffect(() => {
    if (!initialProductsData && !initialTypesData) return;
    if (!productsApi?.util?.upsertQueryData) return;
    if (initialProductsData && !hydratedProductsRef.current) {
      hydratedProductsRef.current = true;
      dispatch(
        productsApi.util.upsertQueryData(
          'getProducts',
          DEFAULT_SSR_PRODUCTS_ARGS,
          initialProductsData,
        ),
      );
    }
    if (initialTypesData && !hydratedTypesRef.current) {
      hydratedTypesRef.current = true;
      dispatch(
        productsApi.util.upsertQueryData(
          'getProductTypes',
          undefined,
          initialTypesData,
        ),
      );
    }
  }, [dispatch, initialProductsData, initialTypesData]);

  const { data: queriedTypesData } = useGetProductTypesQuery(undefined, {
    skip: Boolean(initialTypesData) && !hasHydratedTypes,
  });
  const typesData = queriedTypesData ?? initialTypesData;

  const {
    data: queriedProductsData,
    isLoading: isQueryLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProductsQuery(
    {
      type: productTypeFilter || undefined,
      specification: productSpecificationFilter || undefined,
      search: searchQuery || undefined,
      page: productsPage,
      limit: productsPageSize,
    },
    {
      skip:
        Boolean(initialProductsData) &&
        canUseInitialData &&
        !hasHydratedProducts,
    },
  );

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

  const handleClampPage = useCallback(
    (page: number) => {
      dispatch(setProductsPage(page));
    },
    [dispatch],
  );

  usePaginationClamp({
    page: productsPage,
    pageSize: productsPageSize,
    totalItems: totalProducts,
    isReady: !isLoading && !isFetching && Boolean(productsData),
    onClampPage: handleClampPage,
  });

  const deletion = useProductDeletion();
  const inventorySummary = useInventorySummary(products);

  const handleNavigateToOrder = (orderId: number) => {
    dispatch(setSelectedOrderId(orderId));
    router.push('/orders');
  };

  return (
    <div>
      <ProductsToolbar
        totalProducts={totalProducts}
        inventorySummary={inventorySummary}
        typesData={typesData}
        productTypeFilter={productTypeFilter}
        productSpecificationFilter={productSpecificationFilter}
        onTypeFilterChange={(value) => dispatch(setProductTypeFilter(value))}
        onSpecificationFilterChange={(value) =>
          dispatch(setProductSpecificationFilter(value))
        }
      />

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
                  onRequestDelete={deletion.requestDelete}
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

      {deletion.productToDelete !== null && (
        <ConfirmDeleteModal
          isOpen
          title={t.products.deleteProductConfirmTitle}
          itemTitle={deletion.productToDelete.title}
          itemSubtitle={formatSerialNumber(
            deletion.productToDelete.serialNumber,
          )}
          statusVariant={getProductDotVariant(deletion.productToDelete.isNew)}
          thumbnail={
            <ProductThumb
              photo={deletion.productToDelete.photo}
              type={deletion.productToDelete.type}
              title={deletion.productToDelete.title}
            />
          }
          isDeleting={deletion.isDeleting}
          errorMessage={deletion.deleteError}
          onCancel={deletion.cancelDelete}
          onConfirm={() => void deletion.confirmDelete()}
        />
      )}
    </div>
  );
}
