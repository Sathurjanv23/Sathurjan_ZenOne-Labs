'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckSquare, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/hooks/use-auth';
import { ApiRequestError } from '@/lib/api/client';
import { LoginFormValues, loginSchema } from '@/lib/validation/schemas';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered') === '1';
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await loginMutation.mutateAsync(values);
      router.replace('/dashboard');
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.statusCode === 401) {
          setServerError('Invalid email or password.');
        } else if (error.statusCode === 429) {
          setServerError(
            'Too many sign-in attempts. Please wait a moment and try again.',
          );
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError('Unable to sign in right now. Please try again.');
      }
    }
  };

  const pending = isSubmitting || loginMutation.isPending;

  return (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)] sm:p-7">
      <div className="mb-4">
        <div className="mb-3 inline-flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)]">
            <CheckSquare
              className="h-5 w-5 text-[var(--primary)]"
              aria-hidden="true"
            />
          </span>
          <span className="text-base font-semibold tracking-tight text-[var(--text)]">
            TaskFlow
          </span>
        </div>
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-[var(--text)] sm:text-[26px]">
          Sign in
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Sign in to access your personal tasks and deadlines.
        </p>
      </div>

      {registered && (
        <div
          role="status"
          className="mb-4 rounded-[var(--radius-md)] border border-[var(--success-border)] bg-[var(--success-bg)] px-3.5 py-2.5 text-sm text-[var(--success)]"
        >
          Account created. Sign in with your email and password.
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Email
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            {...register('email')}
          />
          {errors.email && (
            <p
              id="login-email-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Password
          </label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              hasError={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              id="login-password-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            size="lg"
            shape="pill"
            className="w-full"
            isLoading={pending}
          >
            Sign in
          </Button>
        </div>
      </form>

      <p className="mt-4 text-center text-sm text-[var(--muted)]">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] hover:underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
