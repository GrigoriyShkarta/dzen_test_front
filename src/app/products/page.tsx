import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { ProductsPageClient } from '@/features/products/components/ProductsPageClient/ProductsPageClient';
import { fetchInitialProductsSSR } from '@/lib/api/server-api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Продукты | Inventory',
};

export default async function ProductsPage() {
  const { products, types } = await fetchInitialProductsSSR();

  return (
    <PageTransition>
      <ProductsPageClient
        initialProductsData={products}
        initialTypesData={types}
      />
    </PageTransition>
  );
}
