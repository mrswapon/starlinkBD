'use client';

import Link from 'next/link';
import { useMyOrders } from '@/shared/services/opsService';
import { StatusPill, itemsText } from '@/user/components/orders/orderStatus';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// Profile: the 3 most recent orders, with a link to the full list (/orders)
export default function MyOrders({ email }) {
  const { orders, ready } = useMyOrders(email);
  const recent = orders.slice(0, 3);
  const t = useT();

  return (
    <div className="rounded-2xl border border-line bg-card p-6 md:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t('My orders')}</h2>
        {orders.length > 0 && <Link href="/orders" className="text-sm font-semibold text-acc hover:underline">{t('View all ({n})', { n: orders.length })} →</Link>}
      </div>
      {!ready ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-bg/60" />
      ) : orders.length === 0 ? (
        <>
          <p className="mt-4 text-mute">{t('You haven’t ordered anything yet.')}</p>
          <Link href="/shop" className="mt-5 inline-block font-semibold text-acc hover:underline">{t('Go to shop')} →</Link>
        </>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {recent.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="-mx-2 block rounded-lg px-2 py-4 hover:bg-white/5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{t('Order {no}', { no: o.orderNo })}</p>
                    <p className="text-sm text-mute">{formatDate(o.createdAt)} · {formatPrice(o.total)}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                <p className="mt-2 line-clamp-1 text-sm text-mute">{itemsText(o)}</p>
                {o.status === 'cancelled' && o.cancelReason && (
                  <p className="mt-2 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">
                    <span className="font-semibold">{t('Reason:')}</span> {o.cancelReason}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
