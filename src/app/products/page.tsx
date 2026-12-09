import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { ProductsPageClient } from '@/features/products/components/ProductsPageClient/ProductsPageClient';

export const metadata: Metadata = {
  title: 'Продукты | Inventory',
};

export default function ProductsPage() {
  return (
    <PageTransition>
      <ProductsPageClient />
    </PageTransition>
  );
}
