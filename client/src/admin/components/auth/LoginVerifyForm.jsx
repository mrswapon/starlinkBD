'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import AuthHeading from './AuthHeading';
import Button from '@/admin/components/ui/Button';
import { Alert } from '@/admin/components/ui/Display';
import OtpInput from '@/shared/components/OtpInput';
import ResendCode from '@/shared/components/ResendCode';
import DemoCodeNotice from '@/shared/components/DemoCodeNotice';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { OTP_LENGTH, pendingLoginEmail, resendLoginCode, cancelPendingLogin } from '@/admin/auth/adminAuthService';
import { useAdminBase, useAdminHref, safeAdminNext } from '@/admin/context/AdminPathContext';
import { maskEmail } from '@/shared/utils/validation';
import { useT } from '@/shared/i18n/createI18n';

const noop = () => () => {};

// Step 2 of admin sign-in: 6-digit code sent to the admin's email
export default function LoginVerifyForm() {
  const router = useRouter();
  const base = useAdminBase();
  const href = useAdminHref();
  const { verifyLogin } = useAdminAuth();
  // undefined while rendering on the server, then the email (or '' if none)
  const email = useSyncExternalStore(noop, () => pendingLoginEmail() ?? '', () => undefined);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = useT();

  useEffect(() => {
    if (email === '') router.replace(href('/login'));
  }, [email, router, href]);

  if (!email) return <div className="h-72 animate-pulse rounded-xl bg-slate-100" aria-label={t('Loading')} />;

  async function submit(value = code) {
    if (busy) return;
    if (value.length !== OTP_LENGTH) return setError(t('Enter all {n} digits.', { n: OTP_LENGTH }));
    setBusy(true);
    setError('');
    try {
      await verifyLogin(value);
      const next = new URLSearchParams(window.location.search).get('next');
      router.replace(safeAdminNext(base, next));
    } catch (err) {
      setError(t(err.message || 'Verification failed.'));
      setCode('');
      setBusy(false);
      if (err.code === 'NO_PENDING') router.replace(href('/login'));
    }
  }

  return (
    <>
      <AuthHeading icon="mail" title={t('Check your email')}>
        {t('We sent a {n}-digit sign-in code to', { n: OTP_LENGTH })} <span className="font-semibold text-slate-900">{maskEmail(email)}</span>{t('.')}
      </AuthHeading>

      <form onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="space-y-5">
        <DemoCodeNotice purpose="admin_login" email={email} tone="light" />
        <OtpInput tone="light" value={code} onChange={(v) => { setCode(v); setError(''); }} onComplete={submit} length={OTP_LENGTH} error={error} disabled={busy} autoFocus />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" size="lg" loading={busy} className="w-full">{busy ? t('Verifying…') : t('Verify and sign in')}</Button>
        <ResendCode tone="light" onResend={resendLoginCode} />
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t('Not you?')}{' '}
        <Link href={href('/login')} onClick={cancelPendingLogin} className="font-semibold text-amber-700 hover:underline">{t('Use a different account')}</Link>
      </p>
    </>
  );
}
