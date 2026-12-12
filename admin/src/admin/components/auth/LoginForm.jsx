'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthHeading from './AuthHeading';
import Button from '@/admin/components/ui/Button';
import { Input, PasswordInput } from '@/admin/components/ui/Field';
import { Alert } from '@/admin/components/ui/Display';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { useAdminBase, useAdminHref, safeAdminNext } from '@/admin/context/AdminPathContext';
import { emailError } from '@/shared/utils/validation';
import { useT } from '@/shared/i18n/createI18n';

const nextParam = () => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('next'));

export default function LoginForm() {
  const router = useRouter();
  const base = useAdminBase();
  const href = useAdminHref();
  const { status, login } = useAdminAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const t = useT();

  useEffect(() => {
    if (status === 'authenticated') router.replace(safeAdminNext(base, nextParam()));
  }, [status, router, base]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors({});
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (emailError(form.email)) errs.email = t(emailError(form.email));
    if (!form.password) errs.password = t('Enter your password.');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const result = await login(form);
      if (result.needsCode) {
        const next = nextParam();
        router.push(`${href('/login/verify')}${next ? `?next=${encodeURIComponent(next)}` : ''}`);
      } else {
        router.replace(safeAdminNext(base, nextParam()));
      }
    } catch (err) {
      setErrors({ form: t(err.message || 'Sign in failed. Please try again.') });
      setForm((f) => ({ ...f, password: '' }));
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading icon="lock" title={t('Admin sign in')}>{t('Sign in to manage the StarlinkBD website.')}</AuthHeading>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}

        <Input id="email" label={t('Email')} type="email" inputMode="email" autoComplete="username" autoFocus value={form.email} onChange={set('email')} error={errors.email} placeholder="you@company.com" />

        <PasswordInput
          id="password" label={t('Password')} autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password}
          aside={<Link href={href('/forgot-password')} className="text-sm font-medium text-amber-700 hover:underline">{t('Forgot password?')}</Link>}
        />

        <Button type="submit" size="lg" loading={busy} className="w-full">{busy ? t('Signing in…') : t('Sign in')}</Button>
      </form>

    </>
  );
}
