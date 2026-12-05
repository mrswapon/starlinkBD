'use client';

import { useRef, useState } from 'react';
import { usePlans } from '@/shared/services/contentService';
import { submitSupportRequest } from '@/shared/services/opsService';
import { cn } from '@/shared/utils/cn';
import { Field, inputClass as input } from '@/user/components/ui/Field';
import { useI18n } from '@/shared/i18n/createI18n';

const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;
const empty = { name: '', phone: '', location: '', plan: '', message: '' };

// Support request form. Later: POST /api/v1/support (admin sees it in the panel).
export default function SupportForm() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const honeypot = useRef(null);
  const { lang, t } = useI18n();
  // Plan names go to the admin in English (the team's working language)
  const { plans } = usePlans({ lang });
  const { plans: plansEn } = usePlans();
  const planOptions = [...plans.map((p, i) => ({ value: plansEn[i]?.title ?? p.title, label: p.title })), { value: 'Not sure yet', label: t('Not sure yet') }];

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => (errs[key] || errs.form ? { ...errs, [key]: undefined, form: undefined } : errs));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Please enter your name.';
    if (!BD_PHONE.test(form.phone.replace(/[\s-]/g, ''))) errs.phone = 'Enter a valid Bangladeshi number, e.g. 01712 345678.';
    if (!form.location.trim()) errs.location = 'Tell us where you need internet.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      // Admin sees it in Admin → Requests. Phase 4: POST /api/v1/support-requests
      await submitSupportRequest({ ...form, website: honeypot.current?.value ?? '' });
      setSent(true);
    } catch {
      setErrors({ form: 'Could not send your request. Please try again or call us.' });
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex h-full flex-col items-start justify-center rounded-2xl border border-line bg-card p-8">
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-acc/15 text-acc">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
        </span>
        <h3 className="text-xl font-bold">{t('Thanks, {name}!', { name: form.name.trim().split(' ')[0] })}</h3>
        <p className="mt-2 text-mute">{t('We received your request for {location} and will contact you within one working day.', { location: form.location.trim() })}</p>
        <button type="button" onClick={() => { setForm(empty); setSent(false); }} className="mt-6 font-semibold text-acc hover:underline">
          {t('Send another request')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Full name" error={errors.name}>
          <input id="name" value={form.name} onChange={set('name')} autoComplete="name" className={input(errors.name)} placeholder={t('Your name')} />
        </Field>
        <Field id="phone" label="Phone / WhatsApp" error={errors.phone}>
          <input id="phone" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className={input(errors.phone)} placeholder="01XXX XXXXXX" />
        </Field>
        <Field id="location" label="Location" error={errors.location}>
          <input id="location" value={form.location} onChange={set('location')} autoComplete="address-level2" className={input(errors.location)} placeholder={t('District / area')} />
        </Field>
        <Field id="plan" label="Interested in">
          <div className="relative">
            <select id="plan" value={form.plan} onChange={set('plan')} className={cn(input(), 'appearance-none pr-10')}>
              <option value="">{t('Choose a plan')}</option>
              {planOptions.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <svg className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </Field>
        <Field id="message" label="Message (optional)" className="sm:col-span-2">
          <textarea id="message" rows={4} value={form.message} onChange={set('message')} className={cn(input(), 'resize-y')} placeholder={t('Home, office, ship, farm… tell us what you need.')} />
        </Field>
      </div>
      {errors.form && <p role="alert" className="mt-4 text-sm text-red-400">{t(errors.form)}</p>}
      {/* honeypot: hidden from people, bots fill it in (the server ignores those) */}
      <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <button type="submit" disabled={sending} className="mt-6 w-full cursor-pointer rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:opacity-70 sm:w-auto sm:px-10">
        {sending ? t('Sending…') : t('Send request')}
      </button>
    </form>
  );
}

