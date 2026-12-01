'use client';

import Link from 'next/link';
import { useMyOrders } from '@/shared/services/opsService';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

// Status text + colors for the dark website (text always shown, not color alone)
const STATUS = {
  pending: ['Order received', 'bg-amber-400/15 text-amber-300'],
  confirmed: ['Confirmed', 'bg-sky-400/15 text-sky-300'],
  completed: ['Completed', 'bg-green-400/15 text-green-300'],
  cancelled: ['Cancelled', 'bg-red-400/15 text-red-300'],
};

// The signed-in customer's orders (Phase 4: GET /api/v1/orders/mine)
export default function MyOrders({ email }) {
  const { orders, ready } = useMyOrders(email);

  return (
    <div className="rounded-2xl border border-line bg-card p-6 md:col-span-2">
      <h2 className="text-lg font-bold">My orders</h2>
      {!ready ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-bg/60" />
      ) : orders.length === 0 ? (
        <>
          <p className="mt-4 text-mute">You haven’t ordered anything yet.</p>
          <Link href="/shop" className="mt-5 inline-block font-semibold text-acc hover:underline">Go to shop →</Link>
        </>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {orders.map((o) => {
            const [label, cls] = STATUS[o.status];
            return (
              <li key={o.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">Order {o.orderNo}</p>
                    <p className="text-sm text-mute">{formatDate(o.createdAt)} · {formatPrice(o.total)}</p>
                  </div>
                  <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', cls)}>{label}</span>
                </div>
                <p className="mt-2 text-sm text-mute">{o.items.map((i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join(', ')}</p>
                {o.status === 'pending' && <p className="mt-2 text-sm text-mute">Our team will call you to confirm this order.</p>}
                {o.status === 'cancelled' && o.cancelReason && (
                  <p className="mt-2 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">
                    <span className="font-semibold">Reason:</span> {o.cancelReason}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
