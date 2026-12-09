'use client';

import { Button } from '@/components/ui/button/Button';
import { useI18n } from '@/lib/i18n';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  const { t } = useI18n();

  return (
    <div
      className="alert alert-danger d-flex align-items-center justify-content-between gap-3"
      role="alert"
    >
      <div>
        <div className="fw-semibold">{title ?? t.orders.loadErrorTitle}</div>
        <div className="small">{message}</div>
      </div>
      {onRetry && (
        <Button variant="outline-danger" onClick={onRetry}>
          {t.common.retry}
        </Button>
      )}
    </div>
  );
}
