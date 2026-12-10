'use client';

import { useState } from 'react';
import {
  useDeleteOrderMutation,
  useGetOrderByIdQuery,
} from '@/features/orders/api/ordersApi';
import type { OrderSummaryDto } from '@/features/orders/types/order.types';
import { useDeleteProductMutation } from '@/features/products/api/productsApi';
import type { ProductDto } from '@/features/products/types/product.types';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch } from '@/store/hooks';
import { clearSelectedOrder } from '@/store/uiSlice';

export function useOrdersModalsState(selectedOrderId: number | null) {
  const { t } = useI18n();
  const dispatch = useAppDispatch();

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

  const { data: orderToDeleteDetail } = useGetOrderByIdQuery(
    orderToDelete?.id ?? 0,
    { skip: orderToDelete === null },
  );

  const requestDeleteOrder = (target: OrderSummaryDto) => {
    setDeleteError(null);
    setOrderToDelete(target);
  };

  const requestDeleteProduct = (target: ProductDto) => {
    setDeleteError(null);
    setProductToDelete(target);
  };

  const cancelDeleteOrder = () => {
    setDeleteError(null);
    setOrderToDelete(null);
  };

  const cancelDeleteProduct = () => {
    setDeleteError(null);
    setProductToDelete(null);
  };

  const confirmDeleteOrder = async () => {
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

  const confirmDeleteProduct = async () => {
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

  return {
    orderToDelete,
    orderToDeleteDetail,
    productToDelete,
    deleteError,
    isDeletingOrder,
    isDeletingProduct,
    isCreateOrderOpen,
    isCreateProductOpen,
    openCreateOrder: () => setIsCreateOrderOpen(true),
    closeCreateOrder: () => setIsCreateOrderOpen(false),
    openCreateProduct: () => setIsCreateProductOpen(true),
    closeCreateProduct: () => setIsCreateProductOpen(false),
    requestDeleteOrder,
    requestDeleteProduct,
    cancelDeleteOrder,
    cancelDeleteProduct,
    confirmDeleteOrder,
    confirmDeleteProduct,
  };
}
