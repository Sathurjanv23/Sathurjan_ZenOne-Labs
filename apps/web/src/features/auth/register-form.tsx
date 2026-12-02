'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckSquare, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRegister } from '@/hooks/use-auth';
import { ApiRequestError } from '@/lib/api/client';
import { RegisterFormValues, registerSchema } from '@/lib/validation/schemas';

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerMutation.mutateAsync({
        email: values.email,
        password: values.password,
      });
      router.push('/login?registered=1');
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.statusCode === 409) {
          setServerError('An account with this email already exists.');
        } else if (error.statusCode === 429) {
          setServerError(
            'Too many registration attempts. Please wait a moment and try again.',
          );
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError('Unable to create account right now. Please try again.');
      }
    }
  };

  const pending = isSubmitting || registerMutation.isPending;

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
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Start organizing your tasks and due dates securely.
        </p>
      </div>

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
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Email
          </label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            aria-describedby={
              errors.email ? 'register-email-error' : undefined
            }
            {...register('email')}
          />
          {errors.email && (
            <p
              id="register-email-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Password
          </label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              hasError={Boolean(errors.password)}
              aria-describedby="register-password-hint register-password-error"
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
          <p
            id="register-password-hint"
            className="mt-1 text-xs text-[var(--muted)]"
          >
            Use 12–128 characters.
          </p>
          {errors.password && (
            <p
              id="register-password-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Confirm password
          </label>
          <Input
            id="register-confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            hasError={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword
                ? 'register-confirm-password-error'
                : undefined
            }
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p
              id="register-confirm-password-error"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {errors.confirmPassword.message}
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
            Create account
          </Button>
        </div>
      </form>

      <p className="mt-4 text-center text-sm text-[var(--muted)]">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] hover:underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
