'use client';

import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Customer-facing order status names + colors (text is always shown, not color alone).
// label / note are English keys: show them with t().
export const ORDER_STATUS = {
  pending: { label: 'Pending', note: 'Our team will call you to confirm this order.', cls: 'bg-amber-400/15 text-amber-300' },
  confirmed: { label: 'Confirmed', note: 'Confirmed. We’re arranging your delivery.', cls: 'bg-sky-400/15 text-sky-300' },
  completed: { label: 'Completed', note: 'This order is complete.', cls: 'bg-green-400/15 text-green-300' },
  cancelled: { label: 'Cancelled', note: 'This order was cancelled.', cls: 'bg-red-400/15 text-red-300' },
};

export function StatusPill({ status, className }) {
  const t = useT();
  const s = ORDER_STATUS[status] ?? ORDER_STATUS.pending;
  return <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-semibold', s.cls, className)}>{t(s.label)}</span>;
}

export const itemsText = (o) => o.items.map((i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join(', ');
