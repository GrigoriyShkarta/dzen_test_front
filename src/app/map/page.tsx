import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { MapPageClient } from '@/features/warehouses/components/MapPageClient/MapPageClient';

export const metadata: Metadata = {
  title: 'Карта складов | Inventory',
};

export default function MapPage() {
  return (
    <PageTransition>
      <MapPageClient />
    </PageTransition>
  );
}
