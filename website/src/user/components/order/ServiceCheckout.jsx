'use client';

import Link from 'next/link';
import CheckoutForm, { SummaryGroup } from './CheckoutForm';
import { useServices } from '@/shared/services/contentService';
import { placeOrder } from '@/shared/services/opsService';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Order one service: /services/<id>. Same form as the shop checkout; no payment, the team calls.
export default function ServiceCheckout({ id }) {
  const { lang, t } = useI18n();
  const { services, ready } = useServices({ lang });

  if (!ready) return <div className="h-[700px] animate-pulse rounded-2xl bg-card" aria-label={t('Loading')} />;

  const service = services.find((s) => s.id === id);
  if (!service) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-8 text-center">
        <h1 className="text-2xl font-bold">{t('Service not found')}</h1>
        <p className="mt-2 text-mute">{t('This service is not available. Please choose another one.')}</p>
        <Link href="/#services" className="mt-6 inline-block rounded-lg bg-acc px-6 py-3 font-semibold text-accink">{t('Choose a service')}</Link>
      </div>
    );
  }

  const summary = <SummaryGroup title={t('Service')} rows={[[service.name, formatPrice(service.price)]]} />;

  return (
    <CheckoutForm
      backHref="/#services"
      summary={summary}
      totalDue={service.price}
      onSubmit={(v) =>
        placeOrder({
          kind: 'service',
          serviceId: service.id,
          contact: { email: v.email, firstName: v.firstName, lastName: v.lastName, phone: v.phone },
          address: { postcode: v.postcode, line1: v.line1, line2: v.line2, line3: v.line3, city: v.city, district: v.district },
        })
      }
    />
  );
}
