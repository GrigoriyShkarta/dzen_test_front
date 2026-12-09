import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { AnalyticsPageClient } from '@/features/analytics/components/AnalyticsPageClient/AnalyticsPageClient';

export const metadata: Metadata = {
  title: 'Аналитика | Inventory',
};

export default function AnalyticsPage() {
  return (
    <PageTransition>
      <AnalyticsPageClient />
    </PageTransition>
  );
}
