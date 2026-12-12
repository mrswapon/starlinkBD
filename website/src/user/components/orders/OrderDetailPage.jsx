'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/user/auth/useAuth';
import { useMyOrder } from '@/shared/services/opsService';
import { useSettings } from '@/shared/services/contentService';
import { ORDER_STATUS, StatusPill } from './orderStatus';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { DISTRICTS_BN } from '@/user/config/setup';
import { useI18n } from '@/shared/i18n/createI18n';

const STEPS = [
  ['pending', 'Order received'],
  ['confirmed', 'Confirmed'],
  ['completed', 'Completed'],
];

function Card({ title, children, className }) {
  const { t } = useI18n();
  return (
    <section className={cn('rounded-2xl border border-line bg-card p-6', className)}>
      <h2 className="mb-4 text-lg font-bold">{t(title)}</h2>
      {children}
    </section>
  );
}

// One order, for the customer who placed it: /orders/[id]
export default function OrderDetailPage({ id }) {
  const router = useRouter();
  const { status, user } = useAuth();
  const { order, ready } = useMyOrder(user?.email, id);
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });

  useEffect(() => {
    if (status === 'guest') router.replace(`/login?next=/orders/${id}`);
  }, [status, router, id]);

  if (status !== 'authenticated' || !ready) return <div className="h-96 animate-pulse rounded-2xl bg-card" aria-label={t('Loading order')} />;

  if (!order) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-8 text-center">
        <h1 className="text-2xl font-bold">{t('Order not found')}</h1>
        <p className="mt-2 text-mute">{t('This order doesn’t exist or isn’t on your account.')}</p>
        <Link href="/orders" className="mt-6 inline-block rounded-lg bg-acc px-6 py-3 font-semibold text-accink">{t('Back to my orders')}</Link>
      </div>
    );
  }

  const when = (s) => order.statusHistory.find((h) => h.status === s)?.at;
  const reachedIndex = STEPS.findIndex(([s]) => s === order.status);
  const cancelledAt = when('cancelled');
  const per = order.monthly?.period === 'year' ? t('yr') : t('mo');
  const a = order.shippingAddress;

  return (
    <>
      <Link href="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-mute hover:text-ink">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        {t('My orders')}
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-[clamp(1.8rem,4vw,2.4rem)] font-bold">{t('Order {no}', { no: order.orderNo })}</h1>
        <StatusPill status={order.status} className="text-sm" />
      </div>
      <p className="-mt-4 mb-8 text-mute">{t('Placed {date}', { date: formatDate(order.createdAt, true) })}</p>

      {/* Status */}
      {order.status === 'cancelled' ? (
        <div role="status" className="mb-6 rounded-2xl border border-red-400/40 bg-red-400/10 p-5">
          <p className="font-bold text-red-200">{cancelledAt ? t('This order was cancelled on {date}.', { date: formatDate(cancelledAt) }) : t('This order was cancelled.')}</p>
          <p className="mt-1 text-red-100/90">{order.cancelReason ? <><span className="font-semibold">{t('Reason:')}</span> {t(order.cancelReason)}</> : t('No reason was given. Contact us if you have questions.')}</p>
        </div>
      ) : (
        <ol className="mb-6 grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-3" aria-label={t('Order progress')}>
          {STEPS.map(([s, label], i) => {
            const done = i <= reachedIndex;
            return (
              <li key={s} className="flex items-center gap-3" aria-current={i === reachedIndex ? 'step' : undefined}>
                <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold', done ? 'bg-acc text-accink' : 'bg-bg text-mute ring-1 ring-line')}>
                  {done ? '✓' : i + 1}
                </span>
                <span>
                  <span className={cn('block font-semibold', !done && 'text-mute')}>{t(label)}</span>
                  <span className="block text-xs text-mute">{when(s) ? formatDate(when(s)) : i === reachedIndex + 1 ? t('Next') : ''}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {order.status !== 'cancelled' && <p className="-mt-2 mb-6 text-sm text-mute">{t(ORDER_STATUS[order.status]?.note)}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.productId} className="flex items-baseline justify-between gap-4 py-3 first:pt-0">
                  <span className="min-w-0">
                    {it.slug ? <Link href={`/shop/${it.slug}`} className="font-semibold hover:underline">{it.name}</Link> : <span className="font-semibold">{it.name}</span>}
                    <span className="block text-sm text-mute">{it.qty} × {formatPrice(it.price)}</span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatPrice(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
          </Card>

          {order.monthly && (
            <Card title="Your plan">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-mute">{order.monthly.plan}</dt><dd>{order.monthly.service === null ? t('Price confirmed on the call') : `${formatPrice(order.monthly.service)}/${per}`}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-mute">{t('Hardware rental')}</dt><dd>{formatPrice(order.monthly.kit)}/{per}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-mute">{t('Recurring payments start when your Starlink is activated.')}</p>
            </Card>
          )}

          <Card title="Delivery details">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-sm text-mute">{t('Shipping address')}</p>
                {a ? (
                  <address className="not-italic">
                    {[a.line1, a.line2, a.line3].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}
                    <span className="block">{a.city}, {lang === 'bn' ? DISTRICTS_BN[a.district] ?? a.district : a.district}{a.postcode ? ` ${a.postcode}` : ''}</span>
                    <span className="block">{t(a.country)}</span>
                  </address>
                ) : (
                  <p>{order.address}</p>
                )}
              </div>
              <div>
                <p className="mb-1 text-sm text-mute">{t('Contact')}</p>
                <p>{order.customerName}</p>
                <p>{order.phone}</p>
                <p className="break-all">{order.email}</p>
              </div>
            </div>
          </Card>
        </div>

        <aside className="h-fit space-y-6 lg:sticky lg:top-[96px]">
          <Card title="Summary">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-mute">{t('Subtotal')}</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-mute">{t('Shipping & handling')}</dt><dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : t('Free')}</dd></div>
              {order.installation && <div className="flex justify-between"><dt className="text-mute">{t('Installation')}</dt><dd>{formatPrice(order.installationFee)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold"><dt>{t('Total')}</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-mute">{t('Nothing is charged online. Payment is arranged with our team by phone.')}</p>
          </Card>
          <Card title="Need help with this order?">
            <p className="text-sm text-mute">{t('Mention order')} <span className="font-semibold text-ink">{order.orderNo}</span> {t('when you contact us.')}</p>
            {settings.phone && <p className="mt-2 text-sm">{t('Call or WhatsApp:')} <span className="font-semibold">{settings.phone}</span></p>}
            <Link href="/#support" className="mt-4 inline-block font-semibold text-acc hover:underline">{t('Contact support')} →</Link>
          </Card>
        </aside>
      </div>
    </>
  );
}
