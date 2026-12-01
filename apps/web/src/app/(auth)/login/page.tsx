import * as React from 'react';
import { LoadingIndicator } from '@/components/ui/loading-indicator';
import { LoginForm } from '@/features/auth/login-form';

export default function LoginPage() {
  return (
    <React.Suspense fallback={<LoadingIndicator label="Loading sign in..." />}>
      <LoginForm />
    </React.Suspense>
  );
}
