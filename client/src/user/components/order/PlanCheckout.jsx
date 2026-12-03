'use client';

import Link from 'next/link';
import CheckoutForm, { SummaryGroup } from './CheckoutForm';
import { usePlans, useSettings } from '@/shared/services/contentService';
import { placeOrder } from '@/shared/services/opsService';
import { orderDraft } from '@/user/setup/setupDraft';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Page 2 of a plan order: /start/checkout
export default function PlanCheckout() {
  const draft = orderDraft.useValue();
  const { lang, t } = useI18n();
  const { plans, ready } = usePlans({ lang });
  const { settings } = useSettings({ lang });

  if (draft === undefined || !ready) return <div className="h-[700px] animate-pulse rounded-2xl bg-card" aria-label={t('Loading')} />;

  const plan = draft && plans.find((p) => p.id === draft.planId);
  if (!plan) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-8 text-center">
        <h1 className="text-2xl font-bold">{t('Choose a plan first')}</h1>
        <p className="mt-2 text-mute">{t('Pick the plan you want, then continue to checkout.')}</p>
        <Link href="/start" className="mt-6 inline-block rounded-lg bg-acc px-6 py-3 font-semibold text-accink">{t('Choose a plan')}</Link>
      </div>
    );
  }

  const per = plan.billingPeriod === 'year' ? t('yr') : t('mo');
  const summary = (
    <>
      <SummaryGroup
        title={plan.billingPeriod === 'year' ? t('Recurring Yearly Payment') : t('Recurring Monthly Payment')}
        rows={[
          [plan.title, plan.price === null ? t('Contact us') : `${formatPrice(plan.price)}/${per}*`],
          [t('Hardware Rental'), `${formatPrice(plan.kitMonthly)}/${per}*`],
        ]}
        note={t('* The first payment for service starts when your Starlink is activated. Our team confirms it on the call.')}
      />
      <SummaryGroup
        title={t('One-Time Payment')}
        rows={[
          [t('Starlink Kit ({plan})', { plan: plan.title }), formatPrice(plan.hardwareUpfront)],
          [t('Shipping & Handling'), formatPrice(settings.shippingFee)],
        ]}
      />
    </>
  );

  return (
    <CheckoutForm
      backHref={`/start?service=${draft.service}`}
      summary={summary}
      totalDue={plan.hardwareUpfront + settings.shippingFee}
      onSubmit={async (v) => {
        const res = await placeOrder({
          kind: 'plan',
          service: draft.service,
          planId: plan.id,
          contact: { email: v.email, firstName: v.firstName, lastName: v.lastName, phone: v.phone },
          address: { postcode: v.postcode, line1: v.line1, line2: v.line2, line3: v.line3, city: v.city, district: v.district },
        });
        // (the chosen plan stays remembered for next time; clearing it here would
        // swap this page to "Choose a plan first" before the success message shows)
        return res;
      }}
    />
  );
}
