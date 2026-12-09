'use client';

import  { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/ui/icons/Icons';
import { useI18n } from '@/lib/i18n';
import styles from './Modal.module.scss';

export interface ModalProps {
  isOpen: boolean;
  title: string;
  closeAriaLabel?: string;
  isBusy?: boolean;
  onClose: () => void;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  isOpen,
  title,
  closeAriaLabel,
  isBusy = false,
  onClose,
  onSubmit,
  footer,
  children,
}: ModalProps) {
  const titleId = useId();
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isBusy, onClose]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const content = (
    <>
      <div className={styles['modal__body']}>{children}</div>
      {footer && <div className={styles['modal__footer']}>{footer}</div>}
    </>
  );

  const modalNode = (
    <div
      className={styles['modal__backdrop']}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className={styles['modal__dialog']}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className={styles['modal__close']}
          aria-label={closeAriaLabel ?? t.common.closeModal}
          disabled={isBusy}
          onClick={onClose}
        >
          <CloseIcon size={15} />
        </button>

        <div className={styles['modal__header']}>
          <h2 id={titleId} className={styles['modal__title']}>
            {title}
          </h2>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} noValidate>
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}
