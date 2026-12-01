'use client';

import Link from 'next/link';
import { useState } from 'react';
import AuthHeading from './AuthHeading';
import Button from '@/admin/components/ui/Button';
import { Input, PasswordInput } from '@/admin/components/ui/Field';
import { Alert } from '@/admin/components/ui/Display';
import OtpInput from '@/shared/components/OtpInput';
import ResendCode from '@/shared/components/ResendCode';
import DemoCodeNotice from '@/shared/components/DemoCodeNotice';
import { OTP_LENGTH, requestPasswordReset, verifyResetCode, resetPassword } from '@/admin/auth/adminAuthService';
import { ADMIN_MIN_PASSWORD } from '@/admin/config/adminConfig';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { emailError, passwordError, maskEmail } from '@/shared/utils/validation';
import { cn } from '@/shared/utils/cn';

const STEPS = ['Email', 'Code', 'New password'];

// Admin password reset: email -> code -> new password -> done
export default function ForgotPasswordForm() {
  const href = useAdminHref();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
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

  const sendEmail = (e) => {
    e.preventDefault();
    const err = emailError(email);
    if (err) return setErrors({ email: err });
    run(async () => {
      await requestPasswordReset(email);
      setErrors({});
      setStep(1);
    });
  };

  const sendCode = (value = code) => {
    if (busy) return;
    if (value.length !== OTP_LENGTH) return setErrors({ code: `Enter all ${OTP_LENGTH} digits.` });
    run(async () => {
      try {
        const { resetToken } = await verifyResetCode({ email, code: value });
        setToken(resetToken);
        setErrors({});
        setStep(2);
      } catch (err) {
        setCode('');
        throw err;
      }
    });
  };

  const sendPassword = (e) => {
    e.preventDefault();
    const errs = {};
    const pErr = passwordError(pw.password, ADMIN_MIN_PASSWORD);
    if (pErr) errs.password = pErr;
    if (pw.confirm !== pw.password) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run(async () => {
      await resetPassword({ email, resetToken: token, password: pw.password });
      setStep(3);
    });
  };

  if (step === 3) {
    return (
      <>
        <AuthHeading icon="check" title="Password updated">You can now sign in with your new password.</AuthHeading>
        <Button href={href('/login')} size="lg" className="w-full">Back to sign in</Button>
      </>
    );
  }

  return (
    <>
      <ol className="mb-6 flex gap-2 text-xs font-medium" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-1.5" aria-current={i === step ? 'step' : undefined}>
            <span className={cn('h-1 rounded-full', i <= step ? 'bg-acc' : 'bg-slate-200')} />
            <span className={i <= step ? 'text-slate-900' : 'text-slate-400'}>{label}</span>
          </li>
        ))}
      </ol>

      {errors.form && <Alert tone="error" className="mb-5">{errors.form}</Alert>}

      {step === 0 && (
        <>
          <AuthHeading icon="key" title="Reset your password">Enter your admin email. We’ll send a {OTP_LENGTH}-digit code.</AuthHeading>
          <form onSubmit={sendEmail} noValidate className="space-y-5">
            <Input id="email" label="Email" type="email" inputMode="email" autoComplete="username" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }} error={errors.email} placeholder="you@company.com" />
            <Button type="submit" size="lg" loading={busy} className="w-full">Send code</Button>
          </form>
        </>
      )}

      {step === 1 && (
        <>
          <AuthHeading icon="mail" title="Enter the code">
            If <span className="font-semibold text-slate-900">{maskEmail(email.trim().toLowerCase())}</span> is an admin account, a code is on its way.
          </AuthHeading>
          <form onSubmit={(e) => { e.preventDefault(); sendCode(); }} noValidate className="space-y-5">
            <DemoCodeNotice purpose="admin_reset" email={email} tone="light" />
            <OtpInput tone="light" value={code} onChange={(v) => { setCode(v); setErrors({}); }} onComplete={sendCode} length={OTP_LENGTH} error={errors.code || errors.form} disabled={busy} autoFocus />
            {errors.code && <p className="text-sm text-red-600">{errors.code}</p>}
            <Button type="submit" size="lg" loading={busy} className="w-full">Continue</Button>
            <ResendCode tone="light" onResend={() => requestPasswordReset(email)} />
          </form>
          <button type="button" onClick={() => { setStep(0); setCode(''); setErrors({}); }} className="mt-5 w-full text-center text-sm text-slate-500 hover:text-slate-800">
            ← Use a different email
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <AuthHeading icon="lock" title="Choose a new password">At least {ADMIN_MIN_PASSWORD} characters, with letters and a number.</AuthHeading>
          <form onSubmit={sendPassword} noValidate className="space-y-5">
            <PasswordInput id="password" label="New password" autoComplete="new-password" autoFocus value={pw.password} onChange={(e) => { setPw((p) => ({ ...p, password: e.target.value })); setErrors({}); }} error={errors.password} />
            <PasswordInput id="confirm" label="Confirm new password" autoComplete="new-password" value={pw.confirm} onChange={(e) => { setPw((p) => ({ ...p, confirm: e.target.value })); setErrors({}); }} error={errors.confirm} />
            <Button type="submit" size="lg" loading={busy} className="w-full">Update password</Button>
          </form>
        </>
      )}

      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it? <Link href={href('/login')} className="font-semibold text-amber-700 hover:underline">Back to sign in</Link>
      </p>
    </>
  );
}
