'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import OrderFaq from './OrderFaq';
import { usePlans, useSettings } from '@/shared/services/contentService';
import { orderDraft } from '@/user/setup/setupDraft';
import { SERVICES } from '@/user/config/setup';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

const perPeriod = (p) => (p.billingPeriod === 'year' ? 'yr' : 'mo');
const planPrice = (p) => (p.price === null ? 'Contact us' : `${formatPrice(p.price)}/${perPeriod(p)}`);

function Rule({ children }) {
  return (
    <p className="mt-8 mb-4 flex items-center gap-4 text-xs font-semibold tracking-widest text-mute uppercase">
      {children}
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
    </p>
  );
}

// Page 1 of a plan order (reference: "Order Residential").
// Choose a plan, see what's due today, then Checkout.
export default function OrderPlanPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { plans, ready } = usePlans();
  const { settings } = useSettings();
  const draft = orderDraft.useValue();
  const service = SERVICES[params.get('service')] ? params.get('service') : draft?.service || 'home';
  const [picked, setPicked] = useState(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  // chosen tab: clicked > ?plan= from the home page > saved in draft > first plan
  const plan = plans.find((p) => p.id === picked) ?? plans.find((p) => p.id === params.get('plan')) ?? plans.find((p) => p.id === draft?.planId) ?? plans[0];
  const dueToday = (plan?.hardwareUpfront ?? 0) + settings.shippingFee;

  function checkout() {
    orderDraft.save({ service, planId: plan.id });
    router.push('/start/checkout');
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      <div className="min-w-0">
        <h1 className="text-[clamp(2rem,4.5vw,3rem)] leading-tight font-bold">{SERVICES[service].orderTitle}</h1>
        <p className="mt-1 text-sm text-mute">
          {service === 'home' ? 'Not at a fixed address?' : 'Need it at home?'}{' '}
          <Link href={`/start?service=${service === 'home' ? 'anywhere' : 'home'}`} className="font-semibold text-acc hover:underline">
            {service === 'home' ? 'Order Mobile instead' : 'Order Residential instead'}
          </Link>
        </p>

        <div className="mt-8 space-y-5 text-[1.05rem] leading-relaxed">
          <p>
            Delivery in {settings.deliveryDays} days.
            <br />
            Customers are required to submit identifying information and a copy of a photo ID to receive service.
          </p>
          <p>
            After you place your order, our team will call you and explain how to provide the additional information to complete registration.{' '}
            <strong>Please note, your service will be deactivated if this information is not provided.</strong>
          </p>
          <p className="font-semibold">
            The name under “Contact Information” must exactly match what is shown on your identification document.
            <br />
            Note: Orders must be placed using a local Bangladesh phone number (+880).
          </p>
        </div>

        {settings.phone && <p className="mt-8 text-sm text-mute">To contact our support team, please call {settings.phone}</p>}

        <p className="mt-6 flex items-center gap-2 font-semibold">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg>
          Fast, reliable internet available at:
        </p>
        <p className="mt-1 text-mute">Anywhere in Bangladesh</p>

        {/* Plan tabs */}
        {!ready ? (
          <div className="mt-8 h-80 animate-pulse rounded-2xl bg-card" />
        ) : plans.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-line bg-card p-6 text-mute">No plans are available right now. Please contact us.</p>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-line">
            <div role="tablist" aria-label="Plans" className="grid" style={{ gridTemplateColumns: `repeat(${plans.length}, minmax(0, 1fr))` }}>
              {plans.map((p) => (
                <button
                  key={p.id}
                  role="tab"
                  type="button"
                  aria-selected={p.id === plan.id}
                  onClick={() => setPicked(p.id)}
                  className={cn('px-3 py-5 text-center text-lg font-bold transition-colors', p.id === plan.id ? 'bg-card' : 'bg-bg text-mute hover:text-ink')}
                >
                  {p.title}
                  {p.popular && <span className="ml-2 align-middle text-xs font-semibold text-acc">Popular</span>}
                </button>
              ))}
            </div>
            <div role="tabpanel" className="bg-card px-6 pt-6 pb-8 sm:px-10">
              {plan.description && <p className="text-mute">{plan.description}</p>}

              <Rule>Service</Rule>
              <div className="flex items-baseline justify-between gap-4 text-lg font-bold sm:text-xl">
                <span>{plan.title}</span>
                <span className="text-right">{planPrice(plan)}</span>
              </div>
              {plan.features.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-mute">
                  {plan.features.map((f) => <li key={f}><span className="text-acc">✓</span> {f}</li>)}
                </ul>
              )}

              <Rule>Hardware</Rule>
              <p className="text-sm text-mute">If you cancel service, you will have to return your Starlink hardware rental.</p>
              <div className="mt-5 space-y-4 text-lg font-bold sm:text-xl">
                <div className="flex items-baseline justify-between gap-4"><span>Upfront Hardware Cost</span><span>{formatPrice(plan.hardwareUpfront)}</span></div>
                <div className="flex items-baseline justify-between gap-4"><span>Monthly Kit Fee</span><span>{formatPrice(plan.kitMonthly)}/{perPeriod(plan)}</span></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: total + Checkout */}
      <aside className="h-fit space-y-6 lg:sticky lg:top-[96px]">
        <div>
          <button type="button" onClick={() => setShowBreakdown((v) => !v)} aria-expanded={showBreakdown} className="flex w-full items-center justify-between gap-3 text-left">
            <span className="text-xl font-bold">Total Due Today</span>
            <span className="flex items-center gap-2 text-xl font-bold text-sky-300">
              {formatPrice(dueToday)}
              <svg className={cn('transition-transform', showBreakdown && 'rotate-180')} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </span>
          </button>
          {showBreakdown && plan && (
            <dl className="mt-3 space-y-1.5 rounded-lg bg-card p-4 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Starlink kit ({plan.title})</dt><dd>{formatPrice(plan.hardwareUpfront)}</dd></div>
              <div className="flex justify-between"><dt className="text-mute">Shipping & handling</dt><dd>{formatPrice(settings.shippingFee)}</dd></div>
            </dl>
          )}
          <p className="mt-3 text-sm text-mute">Estimated total. Nothing is charged online — our team confirms the final amount when they call you.</p>
        </div>
        <button
          type="button"
          onClick={checkout}
          disabled={!plan}
          className="w-full rounded-lg bg-white p-4 font-bold text-slate-900 hover:bg-white/90 disabled:opacity-50"
        >
          Checkout
        </button>
        <OrderFaq />
      </aside>
    </div>
  );
}
