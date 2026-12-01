'use client';

import { useState } from 'react';
import { contact } from '@/user/config/home';
import { cn } from '@/shared/utils/cn';

const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;
const empty = { name: '', phone: '', location: '', plan: '', message: '' };

// Support request form. Later: POST /api/v1/support (admin sees it in the panel).
export default function SupportForm() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Please enter your name.';
    if (!BD_PHONE.test(form.phone.replace(/[\s-]/g, ''))) errs.phone = 'Enter a valid Bangladeshi number, e.g. 01712 345678.';
    if (!form.location.trim()) errs.location = 'Tell us where you need internet.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSent(true); // TODO: send to API
  }

  if (sent) {
    return (
      <div role="status" className="flex h-full flex-col items-start justify-center rounded-2xl border border-line bg-card p-8">
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-acc/15 text-acc">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
        </span>
        <h3 className="text-xl font-bold">Thanks, {form.name.trim().split(' ')[0]}!</h3>
        <p className="mt-2 text-mute">We received your request for {form.location.trim()} and will contact you within one working day.</p>
        <button type="button" onClick={() => { setForm(empty); setSent(false); }} className="mt-6 font-semibold text-acc hover:underline">
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Full name" error={errors.name}>
          <input id="name" value={form.name} onChange={set('name')} autoComplete="name" className={input(errors.name)} placeholder="Your name" />
        </Field>
        <Field id="phone" label="Phone / WhatsApp" error={errors.phone}>
          <input id="phone" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className={input(errors.phone)} placeholder="01XXX XXXXXX" />
        </Field>
        <Field id="location" label="Location" error={errors.location}>
          <input id="location" value={form.location} onChange={set('location')} autoComplete="address-level2" className={input(errors.location)} placeholder="District / area" />
        </Field>
        <Field id="plan" label="Interested in">
          <div className="relative">
            <select id="plan" value={form.plan} onChange={set('plan')} className={cn(input(), 'appearance-none pr-10')}>
              <option value="">Choose a plan</option>
              {contact.planOptions.map((p) => <option key={p}>{p}</option>)}
            </select>
            <svg className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </Field>
        <Field id="message" label="Message (optional)" className="sm:col-span-2">
          <textarea id="message" rows={4} value={form.message} onChange={set('message')} className={cn(input(), 'resize-y')} placeholder="Home, office, ship, farm… tell us what you need." />
        </Field>
      </div>
      <button type="submit" className="mt-6 w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] sm:w-auto sm:px-10">
        Send request
      </button>
    </form>
  );
}

function Field({ id, label, error, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-sm text-red-400">{error}</p>}
    </div>
  );
}

function input(error) {
  return cn(
    'block w-full rounded-lg border bg-bg/60 px-4 py-3 text-ink placeholder:text-mute/70 transition-colors focus:outline-none',
    error ? 'border-red-400/70 focus:border-red-400' : 'border-line focus:border-acc'
  );
}
