'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/components/ui';
import { useLoginMutation } from '@/features/auth/api/authApi';
import {
  buildLoginSchema,
  type LoginFormValues,
} from '@/features/auth/schemas/auth.schema';
import type { AuthResponse } from '@/features/auth/types/auth.types';
import { useI18n } from '@/lib/i18n';

interface LoginFormProps {
  className?: string;
  submitClassName?: string;
  onSuccess: (response: AuthResponse) => void;
}

export function LoginForm({
  className,
  submitClassName,
  onSuccess,
}: LoginFormProps) {
  'use no memo';
  const { t } = useI18n();
  const [login, { isLoading }] = useLoginMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = useMemo(
    () => buildLoginSchema(t.validation),
    [t.validation],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      const response = await login(values).unwrap();
      onSuccess(response);
    } catch {
      setSubmitError(t.auth.loginError);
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
        autoComplete="current-password"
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
        loadingText={t.auth.loggingIn}
      >
        {t.auth.loginSubmit}
      </Button>
    </form>
  );
}
