'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/user/auth/useAuth';
import { usePlans } from '@/shared/services/contentService';
import { getSetupQuote, pricingHref, recordPriceCheck, usePricing } from '@/shared/services/pricingService';
import { formatPrice } from '@/shared/utils/format';
import { inputClass } from '@/user/components/ui/Field';
import { useI18n } from '@/shared/i18n/createI18n';

const pin = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" />
  </svg>
);

// /pricing?address=… — how much it costs to set up Starlink at that address.
// Guests are sent to sign in first and come back here afterwards.
export default function PricingPage() {
  const router = useRouter();
  const address = (useSearchParams().get('address') ?? '').trim();
  const { status, user } = useAuth();
  const { lang, t } = useI18n();
  const { plans } = usePlans({ lang });
  const { pricing } = usePricing();
  const note = (lang === 'bn' && pricing.noteBn) || pricing.note;
  const [quote, setQuote] = useState(null);
  const [draft, setDraft] = useState(address);
  const [editing, setEditing] = useState(!address);

  useEffect(() => {
    if (status === 'guest') router.replace(`/login?next=${encodeURIComponent(address ? pricingHref(address) : '/pricing')}`);
  }, [status, address, router]);

  useEffect(() => {
    let live = true;
    if (status !== 'authenticated' || !address) return undefined;
    getSetupQuote(address).then(
      (q) => {
        if (!live) return;
        setQuote(q);
        // sales lead for the team (Admin → Requests → Price checks)
        recordPriceCheck({ address: q.address, customer: user, total: q.total });
      },
      () => live && setQuote(null)
    );
    return () => {
      live = false;
    };
  }, [status, address, user, pricing]);

  function changeAddress(e) {
    e.preventDefault();
    if (draft.trim().length < 3) return;
    setEditing(false);
    setQuote(null);
    router.replace(pricingHref(draft));
  }

  if (status !== 'authenticated') return <div className="h-[520px] animate-pulse rounded-2xl bg-card" aria-label={t('Loading')} />;

  const monthly = plans.filter((p) => p.price !== null && p.ctaType === 'order');

  return (
    <>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.3em] text-acc uppercase">{t('Setup price')}</p>
        <h1 className="text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-semibold">{t('Starlink at your location')}</h1>
      </div>

      {/* Address */}
      <div className="mb-6 rounded-2xl border border-line bg-card p-5 sm:p-6">
        {editing ? (
          <form onSubmit={changeAddress} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="pricing-address" className="sr-only">{t('Your address')}</label>
            <input id="pricing-address" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="street-address" placeholder={t('House, road, area, district')} className={inputClass()} autoFocus />
            <button type="submit" className="shrink-0 rounded-lg bg-acc px-6 py-3 font-semibold text-accink hover:brightness-[.94]">{t('See price')}</button>
          </form>
        ) : (
          <div className="flex items-start gap-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-acc/15 text-acc">{pin}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-mute">{t('Installation address')}</p>
              <p className="text-lg font-semibold break-words">{address}</p>
            </div>
            <button type="button" onClick={() => { setDraft(address); setEditing(true); }} className="shrink-0 text-sm font-semibold text-acc hover:underline">
              {t('Change')}
            </button>
          </div>
        )}
      </div>

      {address && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {/* One-time setup cost */}
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
            <h2 className="mb-5 text-xl font-semibold">{t('One-time setup cost')}</h2>
            {quote ? (
              <>
                <ul className="divide-y divide-line">
                  {quote.items.map((i) => (
                    <li key={i.key} className="flex items-center justify-between gap-4 py-3.5">
                      <span>{t(i.label)}</span>
                      <span className="font-semibold whitespace-nowrap">{i.amount ? formatPrice(i.amount) : t('Free')}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-end justify-between gap-4 border-t border-line pt-5">
                  <span className="font-semibold">{t('Total to set up')}</span>
                  <span className="text-[clamp(1.8rem,3.4vw,2.4rem)] leading-none font-bold text-acc">{formatPrice(quote.total)}</span>
                </div>
                {note && <p className="mt-5 text-sm text-mute">{note}</p>}
              </>
            ) : (
              <div className="h-48 animate-pulse rounded-xl bg-white/5" aria-label={t('Loading')} />
            )}
          </div>

          {/* Monthly plans */}
          <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
            <h2 className="mb-5 text-xl font-semibold">{t('Then pay monthly')}</h2>
            <ul className="space-y-3">
              {monthly.map((p) => (
                <li key={p.id}>
                  <Link href={`/start?service=home&plan=${p.id}`} className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3.5 transition-colors hover:border-acc/60">
                    <span className="min-w-0">
                      <span className="block font-semibold">{p.title}</span>
                      <span className="block truncate text-sm text-mute">{p.description}</span>
                    </span>
                    <span className="font-bold whitespace-nowrap">{formatPrice(p.price)}<span className="text-sm font-medium text-mute">/{p.billingPeriod === 'year' ? t('yr') : t('mo')}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/start?service=home" className="mt-6 block rounded-lg bg-acc py-3.5 text-center font-semibold text-accink hover:brightness-[.94]">
              {t('Continue to order')}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
