'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/components/ui';
import { useChangePasswordMutation } from '@/features/auth/api/authApi';
import {
  buildChangePasswordSchema,
  type ChangePasswordFormValues,
} from '@/features/auth/schemas/auth.schema';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { getErrorStatus } from '@/features/auth/utils/auth-error';
import { useI18n } from '@/lib/i18n';
import styles from '../SettingsPageClient/SettingsPageClient.module.scss';

interface PasswordSettingsCardProps {
  onSuccess: (response: AuthResponse) => void;
}

export function PasswordSettingsCard({ onSuccess }: PasswordSettingsCardProps) {
  'use no memo';
  const { t } = useI18n();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const schema = useMemo(
    () => buildChangePasswordSchema(t.validation),
    [t.validation],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const response = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      onSuccess(response);
      reset();
      setSuccessMessage(t.settings.passwordChanged);
    } catch (error) {
      const status = getErrorStatus(error);
      setErrorMessage(
        status === 400
          ? t.settings.wrongCurrentPassword
          : t.settings.passwordError,
      );
    }
  };

  return (
    <div className={styles['settings-page__card']}>
      <h2 className={styles['settings-page__card-title']}>
        {t.settings.passwordTitle}
      </h2>
      <p className={styles['settings-page__card-subtitle']}>
        {t.settings.passwordSubtitle}
      </p>

      {successMessage && (
        <div className="alert alert-success py-2 px-3 small" role="status">
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {errorMessage}
        </div>
      )}

      <form
        className={styles['settings-page__form']}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <Input
          type="password"
          autoComplete="current-password"
          label={t.settings.currentPasswordLabel}
          placeholder={t.settings.currentPasswordPlaceholder}
          error={errors.currentPassword?.message}
          disabled={isLoading}
          {...register('currentPassword')}
        />

        <Input
          type="password"
          autoComplete="new-password"
          label={t.settings.newPasswordLabel}
          placeholder={t.settings.newPasswordPlaceholder}
          error={errors.newPassword?.message}
          disabled={isLoading}
          {...register('newPassword')}
        />

        <Input
          type="password"
          autoComplete="new-password"
          label={t.settings.confirmPasswordLabel}
          placeholder={t.settings.confirmPasswordPlaceholder}
          error={errors.confirmPassword?.message}
          disabled={isLoading}
          {...register('confirmPassword')}
        />

        <div className={styles['settings-page__actions']}>
          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            loadingText={t.settings.changingPassword}
          >
            {t.settings.changePassword}
          </Button>
        </div>
      </form>
    </div>
  );
}
