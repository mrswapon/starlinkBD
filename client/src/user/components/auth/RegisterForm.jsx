'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, PasswordInput, inputClass } from '@/user/components/ui/Field';
import { useAuth, safeNext, withNext } from '@/user/auth/useAuth';
import { emailError, phoneError, passwordError } from '@/shared/utils/validation';
import { useT } from '@/shared/i18n/createI18n';

const empty = { name: '', email: '', phone: '', password: '', confirm: '' };

export default function RegisterForm() {
  const router = useRouter();
  const { status, register } = useAuth();
  const t = useT();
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
    errs.email = emailError(form.email);
    errs.phone = phoneError(form.phone);
    errs.password = passwordError(form.password);
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.';
    return Object.fromEntries(Object.entries(errs).filter(([, v]) => v));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const { email } = await register(form);
      // Next: enter the code we emailed
      router.push(withNext(`/verify-email?email=${encodeURIComponent(email)}`));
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
      <h1 className="text-3xl font-bold">{t('Create your account')}</h1>
      <p className="mt-2 text-mute">{t('Order a plan, track installation and get support in one place.')}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">{t(errors.form)}</p>}

        {text('name', 'Full name', { autoComplete: 'name', autoFocus: true, placeholder: t('Your name') })}
        {text('email', 'Email', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: t('you@example.com') })}
        {text('phone', 'Phone / WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '01XXX XXXXXX' })}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="password" label="Password" error={errors.password}>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} placeholder={t('8+ characters')} />
          </Field>
          <Field id="confirm" label="Confirm password" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} placeholder={t('Repeat password')} />
          </Field>
        </div>

        <button type="submit" disabled={submitting} className="w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-wait disabled:opacity-70">
          {submitting ? t('Creating account…') : t('Create account')}
        </button>
      </form>

      <p className="mt-8 rounded-xl border border-line bg-card p-4 text-center text-mute">
        {t('Already have an account?')}{' '}
        <Link href="/login" className="font-semibold text-acc hover:underline">{t('Sign in')}</Link>
      </p>
    </>
  );
}
