import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { OrdersPageClient } from '@/features/orders/components/OrdersPageClient/OrdersPageClient';
import { fetchInitialOrdersSSR } from '@/lib/api/server-api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Приходы | Inventory',
};

export default async function OrdersPage() {
  const initialData = await fetchInitialOrdersSSR();

  return (
    <PageTransition>
      <OrdersPageClient initialData={initialData} />
    </PageTransition>
  );
}
