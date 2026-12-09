'use client';

interface EmptyStateProps {
  title: string;
  description?: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="bg-white border rounded p-4 text-center text-muted">
      <div className="fw-semibold text-dark mb-1">{title}</div>
      {description && <div className="small">{description}</div>}
    </div>
  );
}
