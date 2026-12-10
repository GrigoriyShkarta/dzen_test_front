'use client';

import { useEffect, useRef } from 'react';
import { DEFAULT_PAGE_SIZE } from '@/lib/helpers/pagination';
import {
  getStoredOrdersPageSize,
  getStoredProductsPageSize,
  getStoredProductSpecificationFilter,
  getStoredProductTypeFilter,
  getStoredSearchQuery,
  getStoredSelectedOrderId,
  setStoredOrdersPageSize,
  setStoredProductsPageSize,
  setStoredProductSpecificationFilter,
  setStoredProductTypeFilter,
  setStoredSearchQuery,
  setStoredSelectedOrderId,
} from '@/lib/browser/storage';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setOrdersPageSize,
  setProductsPageSize,
  setProductSpecificationFilter,
  setProductTypeFilter,
  setSearchQuery,
  setSelectedOrderId,
} from '@/store/uiSlice';

export function StorageSyncProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const dispatch = useAppDispatch();
  const productTypeFilter = useAppSelector(
    (state) => state.ui.productTypeFilter,
  );
  const productSpecificationFilter = useAppSelector(
    (state) => state.ui.productSpecificationFilter,
  );
  const selectedOrderId = useAppSelector((state) => state.ui.selectedOrderId);
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const ordersPageSize = useAppSelector((state) => state.ui.ordersPageSize);
  const productsPageSize = useAppSelector((state) => state.ui.productsPageSize);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    const storedFilter = getStoredProductTypeFilter();
    const storedSpecFilter = getStoredProductSpecificationFilter();
    const storedOrderId = getStoredSelectedOrderId();
    const storedSearch = getStoredSearchQuery();
    const storedOrdersSize = getStoredOrdersPageSize();
    const storedProductsSize = getStoredProductsPageSize();

    if (storedFilter) {
      dispatch(setProductTypeFilter(storedFilter));
    }
    if (storedSpecFilter) {
      dispatch(setProductSpecificationFilter(storedSpecFilter));
    }
    if (storedOrderId !== null) {
      dispatch(setSelectedOrderId(storedOrderId));
    }
    if (storedSearch) {
      dispatch(setSearchQuery(storedSearch));
    }
    if (storedOrdersSize !== DEFAULT_PAGE_SIZE) {
      dispatch(setOrdersPageSize(storedOrdersSize));
    }
    if (storedProductsSize !== DEFAULT_PAGE_SIZE) {
      dispatch(setProductsPageSize(storedProductsSize));
    }
    hasHydratedRef.current = true;
  }, [dispatch]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredProductTypeFilter(productTypeFilter);
  }, [productTypeFilter]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredProductSpecificationFilter(productSpecificationFilter);
  }, [productSpecificationFilter]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredSelectedOrderId(selectedOrderId);
  }, [selectedOrderId]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredSearchQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredOrdersPageSize(ordersPageSize);
  }, [ordersPageSize]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    setStoredProductsPageSize(productsPageSize);
  }, [productsPageSize]);

  return <>{children}</>;
}
