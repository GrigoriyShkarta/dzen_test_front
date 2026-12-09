import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { OrdersPageClient } from '@/features/orders/components/OrdersPageClient/OrdersPageClient';

export const metadata: Metadata = {
  title: 'Приходы | Inventory',
};

export default function OrdersPage() {
  return (
    <PageTransition>
      <OrdersPageClient />
    </PageTransition>
  );
}
