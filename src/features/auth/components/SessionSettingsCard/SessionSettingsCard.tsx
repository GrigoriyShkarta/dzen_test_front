'use client';

import { useState } from 'react';
import { useAuthActions } from '@/components/providers/AuthProvider';
import { Button, LogOutIcon, Modal } from '@/components/ui';
import type { AuthUser } from '@/features/auth/types/auth.types';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from '../SettingsPageClient/SettingsPageClient.module.scss';

interface SessionSettingsCardProps {
  user: AuthUser | null;
}

export function SessionSettingsCard({ user }: SessionSettingsCardProps) {
  const { t } = useI18n();
  const { logout } = useAuthActions();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleCloseConfirm = () => {
    if (isLoggingOut) return;
    setIsConfirmOpen(false);
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setIsConfirmOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          styles['settings-page__card'],
          styles['settings-page__card--wide'],
        )}
      >
        <h2 className={styles['settings-page__card-title']}>
          {t.settings.sessionTitle}
        </h2>
        <p className={styles['settings-page__card-subtitle']}>
          {t.settings.sessionSubtitle}
        </p>

        <div className={styles['settings-page__session-row']}>
          <div className={styles['settings-page__session-meta']}>
            <span className={styles['settings-page__session-user']}>
              {user ? `${user.name} (${user.email})` : '—'}
            </span>
            {user && (
              <span className={styles['settings-page__session-role']}>
                {t.settings.roleLabel} {user.role}
              </span>
            )}
          </div>

          <Button
            variant="outline-danger"
            leftIcon={<LogOutIcon size={15} />}
            disabled={isLoggingOut}
            onClick={() => setIsConfirmOpen(true)}
          >
            {t.settings.logoutButton}
          </Button>
        </div>
      </div>

      <Modal
        isOpen={isConfirmOpen}
        title={t.settings.logoutConfirmTitle}
        closeAriaLabel={t.common.closeConfirmModal}
        isBusy={isLoggingOut}
        onClose={handleCloseConfirm}
        footer={
          <>
            <Button
              variant="cancel"
              disabled={isLoggingOut}
              onClick={handleCloseConfirm}
            >
              {t.common.cancel}
            </Button>
            <Button
              variant="pill-danger"
              isLoading={isLoggingOut}
              loadingText={t.settings.loggingOut}
              leftIcon={<LogOutIcon size={14} />}
              onClick={() => void handleConfirmLogout()}
            >
              {t.nav.logout}
            </Button>
          </>
        }
      >
        <p className="mb-0 text-muted small">
          {t.settings.logoutConfirmDescription}
        </p>
      </Modal>
    </>
  );
}
