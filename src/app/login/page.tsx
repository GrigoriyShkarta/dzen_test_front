import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { AuthPageClient } from '@/features/auth/components/AuthPageClient/AuthPageClient';

export const metadata: Metadata = {
  title: 'Вход | Inventory',
};

export default function LoginPage() {
  return (
    <PageTransition>
      <AuthPageClient />
    </PageTransition>
  );
}
