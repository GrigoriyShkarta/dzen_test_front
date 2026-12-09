import type { Metadata } from 'next';
import { PageTransition } from '@/components/ui/page-transition/PageTransition';
import { SettingsPageClient } from '@/features/auth/components/SettingsPageClient/SettingsPageClient';

export const metadata: Metadata = {
  title: 'Настройки | Inventory',
};

export default function SettingsPage() {
  return (
    <PageTransition>
      <SettingsPageClient />
    </PageTransition>
  );
}
