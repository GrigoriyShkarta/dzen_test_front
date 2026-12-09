'use client';

import { Button } from '@/components/ui/button/Button';
import { TrashIcon } from '@/components/ui/icons/Icons';
import { Modal } from '@/components/ui/modal/Modal';
import {
  StatusDot,
  type StatusDotProps,
} from '@/components/ui/status-dot/StatusDot';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './Modal.module.scss';

export interface ConfirmDeletePreviewItem {
  id?: number | string;
  title: string;
  subtitle?: string;
  thumbnail?: React.ReactNode;
  statusVariant?: StatusDotProps['variant'];
}

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  items?: ConfirmDeletePreviewItem[];
  itemTitle?: string;
  itemSubtitle?: string;
  thumbnail?: React.ReactNode;
  statusVariant?: StatusDotProps['variant'];
  isDeleting: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  isOpen,
  title,
  items,
  itemTitle,
  itemSubtitle,
  thumbnail,
  statusVariant = 'new',
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const { t } = useI18n();

  const resolvedItems: ConfirmDeletePreviewItem[] =
    items && items.length > 0
      ? items
      : itemTitle
        ? [
            {
              id: 'single',
              title: itemTitle,
              subtitle: itemSubtitle,
              thumbnail,
              statusVariant,
            },
          ]
        : [];

  return (
    <Modal
      isOpen={isOpen}
      title={title}
      closeAriaLabel={t.common.closeConfirmModal}
      isBusy={isDeleting}
      onClose={onCancel}
      footer={
        <>
          <Button variant="cancel" disabled={isDeleting} onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button
            variant="pill-danger"
            isLoading={isDeleting}
            loadingText={t.common.deleting}
            leftIcon={<TrashIcon size={14} />}
            onClick={onConfirm}
          >
            {t.common.delete}
          </Button>
        </>
      }
    >
      <div className={styles['modal__preview-list']}>
        {resolvedItems.map((item, index) => (
          <div
            key={item.id ?? index}
            className={styles['modal__preview']}
          >
            <StatusDot variant={item.statusVariant ?? 'new'} />
            {item.thumbnail && (
              <div className={styles['modal__preview-thumb']}>
                {item.thumbnail}
              </div>
            )}
            <div className={styles['modal__preview-info']}>
              <div className={styles['modal__preview-title']}>{item.title}</div>
              {item.subtitle && (
                <div className={styles['modal__preview-sub']}>
                  {item.subtitle}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {errorMessage && (
        <div
          className={cn(
            'alert alert-danger py-2 small',
            styles['modal__error'],
          )}
          role="alert"
        >
          {errorMessage}
        </div>
      )}
    </Modal>
  );
}
