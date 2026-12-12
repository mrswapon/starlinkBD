'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import OrderFaq from './OrderFaq';
import { Field, inputClass } from '@/user/components/ui/Field';
import { useAuth } from '@/user/auth/useAuth';
import { checkoutForm, EMPTY_CHECKOUT } from '@/user/setup/setupDraft';
import { DISTRICTS, DISTRICTS_BN } from '@/user/config/setup';
import { emailError, phoneError } from '@/shared/utils/validation';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

// Shared checkout (reference: "Checkout"): Contact Information + Shipping Address,
// Order Summary on the right, "Submit". No payment — the team calls the customer.
// summary: rows for the Order Summary; totalDue: number; onSubmit(values) -> { orderNo }
// Server messages with numbers/names inside are translated by pattern
function orderError(message, t) {
  const stock = /^Only (\d+) × (.+) left in stock\. Please update your cart\.$/.exec(message);
  if (stock) return t('Only {n} × {name} left in stock. Please update your cart.', { n: stock[1], name: stock[2] });
  return t(message);
}

export default function CheckoutForm(props) {
  const saved = checkoutForm.useValue();
  const { status, user } = useAuth();
  const { t } = useI18n();

  if (saved === undefined || status === 'loading') return <div className="h-[700px] animate-pulse rounded-2xl bg-card" aria-label={t('Loading checkout')} />;

  const [first = '', ...rest] = (user?.name ?? '').split(' ');
  const initial = {
    ...EMPTY_CHECKOUT,
    ...(saved ?? {}),
    email: saved?.email || user?.email || '',
    firstName: saved?.firstName || first,
    lastName: saved?.lastName || rest.join(' '),
    phone: saved?.phone || user?.phone || '',
  };
  return <Form {...props} initial={initial} guest={status !== 'authenticated'} />;
}

function Form({ initial, guest, backHref, summary, totalDue, onSubmit, disabled }) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang, t } = useI18n();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const set = (key) => (e) => {
    setV((x) => ({ ...x, [key]: e.target.value }));
    setErrors((x) => ({ ...x, [key]: undefined, form: undefined }));
  };

  function validate() {
    const e = {};
    if (emailError(v.email)) e.email = emailError(v.email);
    if (!v.firstName.trim()) e.firstName = 'Enter your first name.';
    if (!v.lastName.trim()) e.lastName = 'Enter your last name.';
    if (phoneError(v.phone)) e.phone = 'Use a Bangladesh number (+880), e.g. 01712 345678.';
    if (v.postcode.trim() && !/^\d{4}$/.test(v.postcode.trim())) e.postcode = 'Postal codes in Bangladesh have 4 digits.';
    if (v.line1.trim().length < 3) e.line1 = 'Enter your street address.';
    if (!v.city.trim()) e.city = 'Enter your city or town.';
    if (!v.district) e.district = 'Choose your district.';
    return e;
  }

  async function submit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`co-${first}`)?.focus();
      return;
    }
    if (guest) {
      // keep what they typed; Sign in brings them straight back here
      checkoutForm.save(v);
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setBusy(true);
    try {
      const result = await onSubmit(v);
      checkoutForm.clear();
      setDone({ ...result, phone: v.phone });
    } catch (err) {
      setErrors({ form: err.message || 'Could not submit your order. Please try again.' });
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-8 text-center">
        <span className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-green-400/15 text-2xl text-green-300">✓</span>
        <h1 className="text-2xl font-bold">{t('Order submitted')}</h1>
        <p className="mt-2 text-mute">
          {t('Your order number is')} <span className="font-mono font-bold text-ink">{done.orderNo}</span>. {t('Our team will call you on')}{' '}
          <span className="font-semibold text-ink">{done.phone}</span> {t('to confirm it. Nothing has been charged.')}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/orders" className="rounded-lg bg-acc px-6 py-3 font-semibold text-accink hover:brightness-[.94]">{t('View my orders')}</Link>
          <Link href="/" className="rounded-lg border border-line px-6 py-3 font-semibold hover:border-white/30">{t('Back to home')}</Link>
        </div>
      </div>
    );
  }

  const input = (key, label, props = {}) => (
    <Field id={`co-${key}`} label={label} error={errors[key]} className={props.className}>
      <input
        id={`co-${key}`}
        value={v[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `co-${key}-error` : undefined}
        className={inputClass(errors[key])}
        {...props.attrs}
      />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      {/* Left: form */}
      <div className="min-w-0">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-[clamp(2rem,4vw,2.6rem)] font-bold">{t('Checkout')}</h1>
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-mute hover:text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
            {t('Back')}
          </Link>
        </div>

        <div className="space-y-12 rounded-2xl border border-line bg-card p-6 sm:p-8">
          <section aria-labelledby="co-contact">
            <h2 id="co-contact" className="mb-5 text-2xl font-bold">{t('Contact Information')}</h2>
            <div className="space-y-4">
              {input('email', 'Email', { attrs: { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: t('you@example.com') } })}
              <div className="grid gap-4 sm:grid-cols-2">
                {input('firstName', 'First Name', { attrs: { autoComplete: 'given-name' } })}
                {input('lastName', 'Last Name', { attrs: { autoComplete: 'family-name' } })}
              </div>
              {input('phone', 'Phone Number', { attrs: { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '01XXX XXXXXX' } })}
              <p className="text-sm text-mute">{t('Your name must exactly match your photo ID.')}</p>
            </div>
          </section>

          <section aria-labelledby="co-shipping">
            <h2 id="co-shipping" className="mb-5 text-2xl font-bold">{t('Shipping Address')}</h2>
            <div className="space-y-4">
              {input('postcode', 'Zip / Postal Code (optional)', { attrs: { inputMode: 'numeric', autoComplete: 'postal-code', placeholder: '1212' } })}
              {input('line1', 'Address Line 1', { attrs: { autoComplete: 'address-line1', placeholder: t('House, road') } })}
              {input('line2', 'Address Line 2 (optional, e.g. apartment / building)', { attrs: { autoComplete: 'address-line2' } })}
              {input('line3', 'Address Line 3 (optional)', { attrs: { autoComplete: 'address-line3' } })}
              <div className="grid gap-4 sm:grid-cols-2">
                {input('city', 'City / Town', { attrs: { autoComplete: 'address-level2' } })}
                <Field id="co-district" label="District" error={errors.district}>
                  <div className="relative">
                    <select id="co-district" value={v.district} onChange={set('district')} aria-invalid={!!errors.district} className={cn(inputClass(errors.district), 'appearance-none pr-10')}>
                      <option value="">{t('Choose a district')}</option>
                      {DISTRICTS.map((d) => <option key={d} value={d}>{lang === 'bn' ? DISTRICTS_BN[d] ?? d : d}</option>)}
                    </select>
                    <svg className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </div>
                </Field>
              </div>
              <Field id="co-country" label="Country">
                <input id="co-country" value={t('Bangladesh')} disabled className={cn(inputClass(), 'cursor-not-allowed opacity-70')} />
              </Field>
            </div>
          </section>
        </div>
      </div>

      {/* Right: order summary + Submit */}
      <aside className="h-fit space-y-6 lg:sticky lg:top-[96px]">
        <h2 className="text-2xl font-bold">{t('Order Summary')}</h2>
        {summary}
        <div className="flex items-baseline justify-between border-t border-line pt-4 text-xl font-bold">
          <span>{t('Total Due Today')}</span>
          <span>{formatPrice(totalDue)}</span>
        </div>
        <p className="text-sm text-mute">{t('Estimated total. Nothing is charged online — our team confirms the final amount when they call you.')}</p>
        {guest && <p className="rounded-lg border border-acc/40 bg-acc/10 p-3 text-sm">{t('You’ll sign in (or create an account) first, then come right back here. Your details are kept.')}</p>}
        {errors.form && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-300">{orderError(errors.form, t)}</p>}
        <button type="submit" disabled={busy || disabled} className="w-full rounded-lg bg-acc p-4 text-[1.05rem] font-bold text-accink hover:brightness-[.94] disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? t('Submitting…') : t('Submit')}
        </button>
        <OrderFaq />
        <p className="text-xs leading-relaxed text-mute">
          {t('By submitting this order, you agree to our Terms of Service and Privacy Policy. Our team will call you to confirm your order, delivery and payment before anything is charged.')}
        </p>
        <Link href="/#support" className="block text-sm font-semibold underline underline-offset-4 hover:text-acc">{t('Ordering as a business? Contact us')}</Link>
      </aside>
    </form>
  );
}

// "Label .... ৳ 1,234" rows used inside the Order Summary
export function SummaryGroup({ title, rows, note }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <dl className="divide-y divide-line border-y border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 px-3 py-2.5 text-sm">
            <dt>{label}</dt>
            <dd className="shrink-0 text-right">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-2 px-3 text-xs text-mute">{note}</p>}
    </div>
  );
}
