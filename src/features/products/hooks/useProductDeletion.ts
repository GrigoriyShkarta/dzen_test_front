'use client';

import { useState } from 'react';
import { useDeleteProductMutation } from '@/features/products/api/productsApi';
import type { ProductDto } from '@/features/products/types/product.types';
import { useI18n } from '@/lib/i18n';

export function useProductDeletion() {
  const { t } = useI18n();
  const [deleteProduct, { isLoading: isDeleting }] =
    useDeleteProductMutation();
  const [productToDelete, setProductToDelete] = useState<ProductDto | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const requestDelete = (target: ProductDto) => {
    setDeleteError(null);
    setProductToDelete(target);
  };

  const cancelDelete = () => {
    setDeleteError(null);
    setProductToDelete(null);
  };

  const confirmDelete = async () => {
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

  return {
    productToDelete,
    deleteError,
    isDeleting,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}
