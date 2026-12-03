'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import OtpInput from '@/shared/components/OtpInput';
import ResendCode from '@/shared/components/ResendCode';
import DemoCodeNotice from '@/shared/components/DemoCodeNotice';
import AuthBadge from './AuthBadge';
import { useAuth, safeNext } from '@/user/auth/useAuth';
import { OTP_LENGTH, resendVerification } from '@/user/auth/authService';
import { useT } from '@/shared/i18n/createI18n';

// Step 2 of registration: enter the 6-digit code sent by email
export default function VerifyEmailForm() {
  const router = useRouter();
  const email = useSearchParams().get('email') ?? '';
  const { verifyEmail } = useAuth();
  const t = useT();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!email) {
    return (
      <>
        <AuthBadge icon="mail" />
        <h1 className="text-3xl font-bold">{t('Verify your email')}</h1>
        <p className="mt-2 text-mute">{t('We couldn’t find which email to verify.')}</p>
        <Link href="/register" className="mt-8 inline-block font-semibold text-acc hover:underline">← {t('Back to registration')}</Link>
      </>
    );
  }

  async function submit(value = code) {
    if (submitting) return;
    if (value.length !== OTP_LENGTH) {
      setError(t('Enter all {n} digits.', { n: OTP_LENGTH }));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await verifyEmail({ email, code: value });
      router.replace(safeNext('/'));
    } catch (err) {
      setError(t(err.message || 'Verification failed. Please try again.'));
      setCode('');
      setSubmitting(false);
    }
  }

  return (
    <>
      <AuthBadge icon="mail" />
      <h1 className="text-3xl font-bold">{t('Check your email')}</h1>
      <p className="mt-2 text-mute">
        {t('We sent a {n}-digit code to', { n: OTP_LENGTH })} <span className="font-semibold break-all text-ink">{email}</span>. {t('Enter it below to verify your account.')}
      </p>

      <form onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="mt-8 space-y-5">
        <DemoCodeNotice purpose="verify" email={email} />

        <OtpInput
          value={code}
          onChange={(v) => { setCode(v); setError(''); }}
          onComplete={submit}
          length={OTP_LENGTH}
          error={error}
          disabled={submitting}
          autoFocus
        />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

        <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70">
          {submitting ? t('Verifying…') : t('Verify email')}
        </button>

        <ResendCode onResend={() => resendVerification(email)} />
      </form>

      <p className="mt-8 text-center text-sm text-mute">
        {t('Wrong email?')} <Link href="/register" className="font-semibold text-acc hover:underline">{t('Register again')}</Link>
      </p>
    </>
  );
}
