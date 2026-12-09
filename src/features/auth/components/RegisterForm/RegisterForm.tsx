'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/components/ui';
import { useRegisterMutation } from '@/features/auth/api/authApi';
import {
  buildRegisterSchema,
  type RegisterFormValues,
} from '@/features/auth/schemas/auth.schema';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { getErrorStatus } from '@/features/auth/utils/auth-error';
import { useI18n } from '@/lib/i18n';

interface RegisterFormProps {
  className?: string;
  submitClassName?: string;
  onSuccess: (response: AuthResponse) => void;
}

export function RegisterForm({
  className,
  submitClassName,
  onSuccess,
}: RegisterFormProps) {
  'use no memo';
  const { t } = useI18n();
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = useMemo(
    () => buildRegisterSchema(t.validation),
    [t.validation],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      const response = await registerUser(values).unwrap();
      onSuccess(response);
    } catch (error) {
      const status = getErrorStatus(error);
      setSubmitError(
        status === 409 ? t.auth.registerConflictError : t.auth.registerError,
      );
    }
  };

  return (
    <form className={className} onSubmit={handleSubmit(onSubmit)} noValidate>
      {submitError && (
        <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
          {submitError}
        </div>
      )}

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

      <Input
        type="password"
        autoComplete="new-password"
        label={t.auth.passwordLabel}
        placeholder={t.auth.passwordPlaceholder}
        error={errors.password?.message}
        disabled={isLoading}
        {...register('password')}
      />

      <Button
        type="submit"
        variant="primary"
        className={submitClassName}
        isLoading={isLoading}
        loadingText={t.auth.registering}
      >
        {t.auth.registerSubmit}
      </Button>
    </form>
  );
}
