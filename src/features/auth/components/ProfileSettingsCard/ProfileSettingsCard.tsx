'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/components/ui';
import { useUpdateProfileMutation } from '@/features/auth/api/authApi';
import {
  buildProfileSchema,
  type ProfileFormValues,
} from '@/features/auth/schemas/auth.schema';
import type { AuthResponse, AuthUser } from '@/features/auth/types/auth.types';
import { getErrorStatus } from '@/features/auth/utils/auth-error';
import { useI18n } from '@/lib/i18n';
import styles from '../SettingsPageClient/SettingsPageClient.module.scss';

interface ProfileSettingsCardProps {
  user: AuthUser | null;
  onSuccess: (response: AuthResponse) => void;
}

export function ProfileSettingsCard({
  user,
  onSuccess,
}: ProfileSettingsCardProps) {
  'use no memo';
  const { t } = useI18n();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const schema = useMemo(
    () => buildProfileSchema(t.validation),
    [t.validation],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    values: {
      name: user?.name ?? '',
      email: user?.email ?? '',
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const response = await updateProfile({
        name: values.name.trim(),
        email: values.email.trim(),
      }).unwrap();
      onSuccess(response);
      setSuccessMessage(t.settings.profileSaved);
    } catch (error) {
      const status = getErrorStatus(error);
      setErrorMessage(
        status === 409
          ? t.settings.profileConflictError
          : t.settings.profileError,
      );
    }
  };

  return (
    <div className={styles['settings-page__card']}>
      <h2 className={styles['settings-page__card-title']}>
        {t.settings.profileTitle}
      </h2>
      <p className={styles['settings-page__card-subtitle']}>
        {t.settings.profileSubtitle}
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
          type="text"
          autoComplete="name"
          label={t.auth.nameLabel}
          placeholder={t.auth.namePlaceholder}
          error={errors.name?.message}
          disabled={isLoading}
          {...register('name')}
        />

        <Input
          type="email"
          autoComplete="email"
          label={t.auth.emailLabel}
          placeholder={t.auth.emailPlaceholder}
          error={errors.email?.message}
          disabled={isLoading}
          {...register('email')}
        />

        <div className={styles['settings-page__actions']}>
          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            loadingText={t.settings.savingProfile}
          >
            {t.settings.saveProfile}
          </Button>
        </div>
      </form>
    </div>
  );
}
