'use client';

import { Loader } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function OrdersLoading() {
  const { t } = useI18n();
  return <Loader label={t.orders.loading} />;
}
