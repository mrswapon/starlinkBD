'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Field, PasswordInput, inputClass } from '@/user/components/ui/Field';
import OtpInput from '@/shared/components/OtpInput';
import ResendCode from '@/shared/components/ResendCode';
import DemoCodeNotice from '@/shared/components/DemoCodeNotice';
import AuthBadge from './AuthBadge';
import { emailError, passwordError } from '@/shared/utils/validation';
import { OTP_LENGTH, requestPasswordReset, verifyResetCode, resetPassword } from '@/user/auth/authService';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

const STEPS = ['Email', 'Code', 'New password'];

// 1 email -> 2 code from email -> 3 new password -> done
export default function ForgotPasswordFlow() {
  const t = useT();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setErrors({ form: err.message || 'Something went wrong. Please try again.' });
      if (err.code === 'TOKEN_EXPIRED') setStep(0);
    } finally {
      setBusy(false);
    }
  }

  function submitEmail(e) {
    e.preventDefault();
    const err = emailError(email);
    if (err) return setErrors({ email: err });
    run(async () => {
      await requestPasswordReset(email);
      setErrors({});
      setStep(1);
    });
  }

  function submitCode(value = code) {
    if (busy) return;
    if (value.length !== OTP_LENGTH) return setErrors({ code: t('Enter all {n} digits.', { n: OTP_LENGTH }) });
    run(async () => {
      try {
        const { resetToken } = await verifyResetCode({ email, code: value });
        setResetToken(resetToken);
        setErrors({});
        setStep(2);
      } catch (err) {
        setCode('');
        throw err;
      }
    });
  }

  function submitPassword(e) {
    e.preventDefault();
    const errs = {};
    const pErr = passwordError(pw.password);
    if (pErr) errs.password = pErr;
    if (pw.confirm !== pw.password) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run(async () => {
      await resetPassword({ email, resetToken, password: pw.password });
      setStep(3);
    });
  }

  const btn = 'w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70';
  const formError = errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">{t(errors.form)}</p>;

  if (step === 3) {
    return (
      <>
        <AuthBadge icon="check" tone="ok" />
        <h1 className="text-3xl font-bold">{t('Password updated')}</h1>
        <p className="mt-2 text-mute">{t('Your password has been changed. You can now sign in with your new password.')}</p>
        <Link href="/login" className={cn(btn, 'mt-8 block text-center')}>{t('Sign in')}</Link>
      </>
    );
  }

  return (
    <>
      {/* Progress */}
      <ol className="mb-8 flex items-center gap-2 text-xs font-medium" aria-label={t('Progress')}>
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-2" aria-current={i === step ? 'step' : undefined}>
            <span className={cn('h-1 rounded-full', i <= step ? 'bg-acc' : 'bg-line')} />
            <span className={i <= step ? 'text-ink' : 'text-mute'}>{t(label)}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <AuthBadge icon="key" />
          <h1 className="text-3xl font-bold">{t('Forgot your password?')}</h1>
          <p className="mt-2 text-mute">{t('Enter the email you registered with and we’ll send you a {n}-digit reset code.', { n: OTP_LENGTH })}</p>
          <form onSubmit={submitEmail} noValidate className="mt-8 space-y-5">
            {formError}
            <Field id="email" label="Email" error={errors.email}>
              <input
                id="email" type="email" inputMode="email" autoComplete="email" autoFocus
                value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }}
                aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
                className={inputClass(errors.email)} placeholder={t('you@example.com')}
              />
            </Field>
            <button type="submit" disabled={busy} className={btn}>{busy ? t('Sending code…') : t('Send reset code')}</button>
          </form>
        </>
      )}

      {step === 1 && (
        <>
          <AuthBadge icon="mail" />
          <h1 className="text-3xl font-bold">{t('Enter the code')}</h1>
          <p className="mt-2 text-mute">
            {t('If an account exists for')} <span className="font-semibold break-all text-ink">{email.trim()}</span>{t(', we sent a {n}-digit code to it.', { n: OTP_LENGTH })}
          </p>
          <form onSubmit={(e) => { e.preventDefault(); submitCode(); }} noValidate className="mt-8 space-y-5">
            <DemoCodeNotice purpose="reset" email={email} />
            {formError}
            <OtpInput
              value={code}
              onChange={(v) => { setCode(v); setErrors({}); }}
              onComplete={submitCode}
              length={OTP_LENGTH}
              error={errors.code || errors.form}
              disabled={busy}
              autoFocus
            />
            {errors.code && <p className="text-sm text-red-400">{errors.code}</p>}
            <button type="submit" disabled={busy} className={btn}>{busy ? t('Checking…') : t('Continue')}</button>
            <ResendCode onResend={() => requestPasswordReset(email)} />
          </form>
          <button type="button" onClick={() => { setStep(0); setCode(''); setErrors({}); }} className="mt-6 w-full text-center text-sm text-mute hover:text-ink">
            ← {t('Use a different email')}
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <AuthBadge icon="lock" />
          <h1 className="text-3xl font-bold">{t('Set a new password')}</h1>
          <p className="mt-2 text-mute">{t('Choose a strong password you don’t use anywhere else.')}</p>
          <form onSubmit={submitPassword} noValidate className="mt-8 space-y-5">
            {formError}
            <Field id="password" label="New password" error={errors.password}>
              <PasswordInput id="password" autoComplete="new-password" autoFocus value={pw.password} onChange={(e) => { setPw((p) => ({ ...p, password: e.target.value })); setErrors({}); }} error={errors.password} placeholder={t('8+ characters, letters and a number')} />
            </Field>
            <Field id="confirm" label="Confirm new password" error={errors.confirm}>
              <PasswordInput id="confirm" autoComplete="new-password" value={pw.confirm} onChange={(e) => { setPw((p) => ({ ...p, confirm: e.target.value })); setErrors({}); }} error={errors.confirm} placeholder={t('Repeat password')} />
            </Field>
            <button type="submit" disabled={busy} className={btn}>{busy ? t('Saving…') : t('Update password')}</button>
          </form>
        </>
      )}

      <p className="mt-8 text-center text-sm text-mute">
        {t('Remembered it?')} <Link href="/login" className="font-semibold text-acc hover:underline">{t('Back to sign in')}</Link>
      </p>
    </>
  );
}
