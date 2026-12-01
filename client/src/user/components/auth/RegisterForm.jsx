'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, PasswordInput, inputClass } from '@/user/components/ui/Field';
import { useAuth, safeNext } from '@/user/auth/useAuth';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;
const empty = { name: '', email: '', phone: '', password: '', confirm: '' };

export default function RegisterForm() {
  const router = useRouter();
  const { status, register } = useAuth();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') router.replace(safeNext('/'));
  }, [status, router]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => (errs[key] || errs.form ? { ...errs, [key]: undefined, form: undefined } : errs));
  };

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your full name.';
    if (!EMAIL.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!BD_PHONE.test(form.phone.replace(/[\s-]/g, ''))) errs.phone = 'Enter a valid Bangladeshi number, e.g. 01712 345678.';
    if (form.password.length < 8) errs.password = 'Use at least 8 characters.';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errs.password = 'Use letters and at least one number.';
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.';
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await register(form);
      router.replace(safeNext('/'));
    } catch (err) {
      setErrors({ form: err.message || 'Registration failed. Please try again.' });
      setSubmitting(false);
    }
  }

  const text = (id, label, props) => (
    <Field id={id} label={label} error={errors[id]}>
      <input
        id={id} value={form[id]} onChange={set(id)}
        aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined}
        className={inputClass(errors[id])} {...props}
      />
    </Field>
  );

  return (
    <>
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-mute">Order a plan, track installation and get support in one place.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">{errors.form}</p>}

        {text('name', 'Full name', { autoComplete: 'name', autoFocus: true, placeholder: 'Your name' })}
        {text('email', 'Email', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
        {text('phone', 'Phone / WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '01XXX XXXXXX' })}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="password" label="Password" error={errors.password}>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} placeholder="8+ characters" />
          </Field>
          <Field id="confirm" label="Confirm password" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} placeholder="Repeat password" />
          </Field>
        </div>

        <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70">
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 rounded-xl border border-line bg-card p-4 text-center text-mute">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-acc hover:underline">Sign in</Link>
      </p>
    </>
  );
}
