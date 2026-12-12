'use client';

import Section from '@/user/components/ui/Section';
import Card, { CardGrid } from '@/user/components/ui/Card';
import { usePlans, useSettings } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Plans managed in Admin → Plans
export default function Plans() {
  const { lang, t } = useI18n();
  const { plans } = usePlans({ lang });
  const { settings } = useSettings({ lang });
  if (!plans.length) return null;

  return (
    <Section id="plans" band title={settings.plansTitle} lead={settings.plansLead}>
      <CardGrid>
        {plans.map((plan) => (
          <Card key={plan.id} title={plan.title} text={plan.description} className={plan.popular ? 'relative border-acc/60' : undefined}>
            {plan.popular && (
              <span className="absolute -top-3 right-5 rounded-full bg-acc px-3 py-1 text-xs font-bold text-accink">{t('Most popular')}</span>
            )}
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
              className="mt-4 inline-block rounded-lg bg-acc px-[18px] py-2.5 font-semibold text-accink hover:brightness-[.94]"
            >
              {plan.ctaType === 'quote' ? t('Get a quote') : t('Order')}
            </a>
          </Card>
        ))}
      </CardGrid>
    </Section>
  );
}
