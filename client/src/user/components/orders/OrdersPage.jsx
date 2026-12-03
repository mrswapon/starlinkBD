'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/user/auth/useAuth';
import { useMyOrders } from '@/shared/services/opsService';
import { ORDER_STATUS, StatusPill, itemsText } from './orderStatus';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

const TABS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

// Customer's order list with status tabs: /orders
export default function OrdersPage() {
  const router = useRouter();
  const { status, user } = useAuth();
  const { orders, ready } = useMyOrders(user?.email);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    if (status === 'guest') router.replace('/login?next=/orders');
  }, [status, router]);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t, t === 'all' ? orders.length : orders.filter((o) => o.status === t).length])), [orders]);
  const visible = tab === 'all' ? orders : orders.filter((o) => o.status === tab);

  if (status !== 'authenticated' || !ready) return <div className="h-96 animate-pulse rounded-2xl bg-card" aria-label="Loading orders" />;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] font-bold">My orders</h1>
          <p className="mt-1 text-mute">Track your orders. Our team calls you to confirm each one.</p>
        </div>
        <Link href="/profile" className="text-sm font-semibold text-mute hover:text-ink">← My profile</Link>
      </div>

      <div role="tablist" aria-label="Order status" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
              tab === t ? 'border-acc bg-acc text-accink' : 'border-line bg-card hover:border-white/30'
            )}
          >
            {t === 'all' ? 'All' : ORDER_STATUS[t].label}
            <span className={cn('rounded-full px-1.5 text-xs', tab === t ? 'bg-black/15' : 'bg-white/10')}>{counts[t]}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <p className="text-lg font-bold">{orders.length ? `No ${ORDER_STATUS[tab]?.label.toLowerCase() ?? ''} orders` : 'You haven’t ordered anything yet'}</p>
          <p className="mt-1 text-mute">{orders.length ? 'Try another tab.' : 'Choose a plan or browse the shop to get started.'}</p>
          {!orders.length && (
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/start" className="rounded-lg bg-acc px-6 py-3 font-semibold text-accink">Order Starlink</Link>
              <Link href="/shop" className="rounded-lg border border-line px-6 py-3 font-semibold hover:border-white/30">Go to shop</Link>
            </div>
          )}
        </div>
      ) : (
        <ul className="space-y-4">
          {visible.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="block rounded-2xl border border-line bg-card p-5 transition-colors hover:border-acc/50 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-bold">Order {o.orderNo}</p>
                    <p className="text-sm text-mute">Placed {formatDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} item{o.items.reduce((n, i) => n + i.qty, 0) === 1 ? '' : 's'}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                <p className="mt-3 line-clamp-1 text-sm">{itemsText(o)}</p>
                {o.status === 'cancelled' && o.cancelReason && (
                  <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">
                    <span className="font-semibold">Reason:</span> {o.cancelReason}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                  <span className="text-sm text-mute">{ORDER_STATUS[o.status]?.note}</span>
                  <span className="shrink-0 font-bold">{formatPrice(o.total)}</span>
                </div>
                <span className="mt-3 inline-block text-sm font-semibold text-acc">View details →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
