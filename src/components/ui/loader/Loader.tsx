'use client';

import { useI18n } from '@/lib/i18n';

export function Loader({ label }: { label?: string }) {
  const { t } = useI18n();
  const resolvedLabel = label ?? t.common.loading;

  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center py-5"
      role="status"
      aria-live="polite"
    >
      <div className="spinner-border text-success mb-2" aria-hidden="true" />
      <span className="text-muted small">{resolvedLabel}</span>
    </div>
  );
}
