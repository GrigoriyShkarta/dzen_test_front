'use client';

import { PasswordSettingsCard } from '@/features/auth/components/PasswordSettingsCard/PasswordSettingsCard';
import { ProfileSettingsCard } from '@/features/auth/components/ProfileSettingsCard/ProfileSettingsCard';
import { SessionSettingsCard } from '@/features/auth/components/SessionSettingsCard/SessionSettingsCard';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { broadcastAuthEvent } from '@/lib/realtime/auth-broadcast';
import { useI18n } from '@/lib/i18n';
import { setCredentials } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import pageHeaderStyles from '@/styles/page-header.module.scss';
import styles from './SettingsPageClient.module.scss';

export function SettingsPageClient() {
  const { t } = useI18n();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const handleAuthUpdated = (response: AuthResponse) => {
    dispatch(setCredentials(response));
    broadcastAuthEvent({ type: 'AUTH_UPDATED', payload: response });
  };

  return (
    <section
      className={styles['settings-page']}
      aria-label={t.settings.pageTitle}
    >
      <div className={pageHeaderStyles['page-header']}>
        <h1 className={pageHeaderStyles['page-header__title']}>
          {t.settings.pageTitle}
        </h1>
      </div>

      <div className={styles['settings-page__grid']}>
        <ProfileSettingsCard user={user} onSuccess={handleAuthUpdated} />
        <PasswordSettingsCard onSuccess={handleAuthUpdated} />
        <SessionSettingsCard user={user} />
      </div>
    </section>
  );
}
