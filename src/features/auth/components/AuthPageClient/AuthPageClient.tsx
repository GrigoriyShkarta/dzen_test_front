'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandShieldIcon } from '@/components/ui';
import { LoginForm } from '@/features/auth/components/LoginForm/LoginForm';
import { RegisterForm } from '@/features/auth/components/RegisterForm/RegisterForm';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { broadcastAuthEvent } from '@/lib/realtime/auth-broadcast';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { setCredentials } from '@/store/authSlice';
import { useAppDispatch } from '@/store/hooks';
import styles from './AuthPageClient.module.scss';

type AuthMode = 'login' | 'register';

export function AuthPageClient() {
  const [mode, setMode] = useState<AuthMode>('login');
  const { locale, setLocale, t } = useI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();

  const handleAuthSuccess = (response: AuthResponse) => {
    dispatch(setCredentials(response));
    broadcastAuthEvent({ type: 'AUTH_UPDATED', payload: response });
    router.replace('/orders');
  };

  return (
    <section className={styles['auth-page']} aria-label={t.auth.loginTitle}>
      <div className={styles['auth-page__card']}>
        <div className={styles['auth-page__header']}>
          <div className={styles['auth-page__brand']}>
            <BrandShieldIcon />
            <span>INVENTORY</span>
          </div>

          <div
            className={styles['auth-page__lang']}
            role="group"
            aria-label={t.topMenu.languageLabel}
          >
            <button
              type="button"
              className={cn(
                styles['auth-page__lang-btn'],
                locale === 'ru' && styles['auth-page__lang-btn--active'],
              )}
              aria-pressed={locale === 'ru'}
              onClick={() => setLocale('ru')}
            >
              RU
            </button>
            <button
              type="button"
              className={cn(
                styles['auth-page__lang-btn'],
                locale === 'en' && styles['auth-page__lang-btn--active'],
              )}
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
          </div>
        </div>

        <h1 className={styles['auth-page__title']}>
          {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
        </h1>
        <p className={styles['auth-page__subtitle']}>{t.auth.subtitle}</p>

        <div className={styles['auth-page__tabs']} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={cn(
              styles['auth-page__tab'],
              mode === 'login' && styles['auth-page__tab--active'],
            )}
            onClick={() => setMode('login')}
          >
            {t.auth.loginTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={cn(
              styles['auth-page__tab'],
              mode === 'register' && styles['auth-page__tab--active'],
            )}
            onClick={() => setMode('register')}
          >
            {t.auth.registerTab}
          </button>
        </div>

        {mode === 'login' ? (
          <LoginForm
            className={styles['auth-page__form']}
            submitClassName={styles['auth-page__submit']}
            onSuccess={handleAuthSuccess}
          />
        ) : (
          <RegisterForm
            className={styles['auth-page__form']}
            submitClassName={styles['auth-page__submit']}
            onSuccess={handleAuthSuccess}
          />
        )}
      </div>
    </section>
  );
}
