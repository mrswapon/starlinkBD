'use client';

import Image from 'next/image';
import Section from '@/user/components/ui/Section';
import { usePlans, useSettings } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

// Plans managed in Admin → Plans. Each card: details on the left, the plan's photo on the right
// (a satellite-dish picture stands in until the admin uploads one).
export default function Plans() {
  const { lang, t } = useI18n();
  const { plans } = usePlans({ lang });
  const { settings } = useSettings({ lang });
  if (!plans.length) return null;

  return (
    <Section id="plans" band title={settings.plansTitle} lead={settings.plansLead}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-5">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={cn('relative flex items-stretch rounded-xl border border-line bg-card', plan.popular && 'border-acc/60')}
          >
            {plan.popular && (
              <span className="absolute -top-3 right-5 z-10 rounded-full bg-acc px-3 py-1 text-xs font-bold text-accink">{t('Most popular')}</span>
            )}

            {/* left: details */}
            <div className="flex min-w-0 flex-1 flex-col p-[22px]">
              <h3 className="mb-2 text-[1.2rem] font-bold">{plan.title}</h3>
              {plan.description && <p className="text-mute">{plan.description}</p>}
              <div className="mt-1.5 mb-2.5 text-[1.9rem] font-bold">
                {plan.price === null ? t('Contact us') : <>{formatPrice(plan.price)}<span className="text-base font-medium text-mute">/{plan.billingPeriod === 'year' ? t('yr') : t('mo')}</span></>}
              </div>
              {plan.features.length > 0 && (
                <ul className="mb-2 space-y-1.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2"><span className="text-acc">✓</span>{f}</li>
                  ))}
                </ul>
              )}
              <a
                href={plan.ctaType === 'quote' ? '#support' : `/start?plan=${plan.id}`}
                className="mt-auto inline-block self-start rounded-lg bg-acc px-[18px] py-2.5 font-semibold text-accink hover:brightness-[.94]"
              >
                {plan.ctaType === 'quote' ? t('Get a quote') : t('Order')}
              </a>
            </div>

            {/* right: photo, the full height of the card */}
            <div className="relative w-[46%] max-w-[240px] min-w-[132px] shrink-0 self-stretch overflow-hidden rounded-r-[11px] bg-card">
              {plan.cover ? (
                <Image
                  src={plan.cover}
                  alt=""
                  fill
                  sizes="240px"
                  unoptimized={plan.cover.startsWith('data:')}
                  className="object-cover"
                />
              ) : (
                <div aria-hidden="true" className="absolute inset-0 grid place-items-center" style={{ background: 'radial-gradient(120% 90% at 70% 10%, #2f4d7a 0%, #16263f 55%, #0d1522 100%)' }}>
                  <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="text-acc/80">
                    <path d="M4 10a8 8 0 0 1 8-8" /><path d="M4 14a12 12 0 0 1 12-12" opacity=".5" />
                    <path d="M10.5 10.5l8 8" /><circle cx="9" cy="9" r="2.5" /><path d="M13 21l-3-3" /><path d="M17 21h-8" />
                  </svg>
                </div>
              )}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-card to-transparent" />
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
