'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, PasswordInput, inputClass } from '@/user/components/ui/Field';
import { useAuth, safeNext, withNext } from '@/user/auth/useAuth';
import { emailError } from '@/shared/utils/validation';
import { useT } from '@/shared/i18n/createI18n';

export default function SignInForm() {
  const router = useRouter();
  const { status, login } = useAuth();
  const t = useT();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Already signed in -> leave the page
  useEffect(() => {
    if (status === 'authenticated') router.replace(safeNext('/'));
  }, [status, router]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => (errs[key] || errs.form ? { ...errs, [key]: undefined, form: undefined } : errs));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (emailError(form.email)) errs.email = emailError(form.email);
    if (!form.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await login(form);
      router.replace(safeNext('/'));
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        // Account exists but email not confirmed yet -> verify first
        router.push(withNext(`/verify-email?email=${encodeURIComponent(form.email.trim().toLowerCase())}`));
        return;
      }
      setErrors({ form: err.message || 'Sign in failed. Please try again.' });
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-bold">{t('Sign in')}</h1>
      <p className="mt-2 text-mute">{t('Welcome back. Sign in to manage your plan and support requests.')}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">{t(errors.form)}</p>}

        <Field id="email" label="Email" error={errors.email}>
          <input
            id="email" type="email" inputMode="email" autoComplete="email" autoFocus
            value={form.email} onChange={set('email')}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
            className={inputClass(errors.email)} placeholder={t('you@example.com')}
          />
        </Field>

        <Field
          id="password" label="Password" error={errors.password}
          aside={<Link href="/forgot-password" className="text-sm font-medium text-acc hover:underline">{t('Forgot password?')}</Link>}
        >
          <PasswordInput id="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} placeholder={t('Your password')} />
        </Field>

        <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70">
          {submitting ? t('Signing in…') : t('Sign in')}
        </button>
      </form>

      <p className="mt-8 rounded-xl border border-line bg-card p-4 text-center text-mute">
        {t('Don’t have an account?')}{' '}
        <Link href="/register" className="font-semibold text-acc hover:underline">{t('Create one')}</Link>
      </p>
    </>
  );
}
