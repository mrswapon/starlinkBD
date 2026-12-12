import { Suspense } from 'react';
import VerifyEmailForm from '@/user/components/auth/VerifyEmailForm';

export const metadata = { title: 'Verify email | StarlinkBD' };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-card" />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
