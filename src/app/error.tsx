'use client';

import { ErrorState } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useI18n();

  const title =
    locale === 'en' ? 'Something went wrong' : 'Произошла ошибка';
  const message =
    locale === 'en'
      ? 'An unexpected error occurred. Try reloading this view.'
      : 'Произошла непредвиденная ошибка. Попробуйте обновить экран.';

  return (
    <div className="container py-5">
      <ErrorState title={title} message={message} onRetry={reset} />
    </div>
  );
}
