'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, PasswordInput, inputClass } from '@/user/components/ui/Field';
import { useAuth, safeNext } from '@/user/auth/useAuth';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInForm() {
  const router = useRouter();
  const { status, login } = useAuth();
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
    if (!EMAIL.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await login(form);
      router.replace(safeNext('/'));
    } catch (err) {
      setErrors({ form: err.message || 'Sign in failed. Please try again.' });
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-2 text-mute">Welcome back. Sign in to manage your plan and support requests.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">{errors.form}</p>}

        <Field id="email" label="Email" error={errors.email}>
          <input
            id="email" type="email" inputMode="email" autoComplete="email" autoFocus
            value={form.email} onChange={set('email')}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
            className={inputClass(errors.email)} placeholder="you@example.com"
          />
        </Field>

        <Field
          id="password" label="Password" error={errors.password}
          aside={<span className="text-sm text-mute">Forgot password? <span className="opacity-60">(soon)</span></span>}
        >
          <PasswordInput id="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} placeholder="Your password" />
        </Field>

        <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70">
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-8 rounded-xl border border-line bg-card p-4 text-center text-mute">
        Don’t have an account?{' '}
        <Link href="/register" className="font-semibold text-acc hover:underline">Create one</Link>
      </p>
    </>
  );
}
