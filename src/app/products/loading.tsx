'use client';

import { Loader } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function ProductsLoading() {
  const { t } = useI18n();
  return <Loader label={t.products.loading} />;
}
