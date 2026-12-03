'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import DataTable from '@/admin/components/ui/DataTable';
import Pagination from '@/admin/components/ui/Pagination';
import { Badge, Card, EmptyState, PageHeader } from '@/admin/components/ui/Display';
import { SearchInput } from '@/admin/components/ui/Controls';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useOrders } from '@/shared/services/opsService';
import { ORDER_STATUS, timeAgo } from '@/admin/config/statuses';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

const PAGE_SIZE = 10;
const TABS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

export default function OrdersList() {
  const router = useRouter();
  const href = useAdminHref();
  const { orders, ready } = useOrders();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t, t === 'all' ? orders.length : orders.filter((o) => o.status === t).length])), [orders]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (tab === 'all' || o.status === tab) &&
        (!term || o.orderNo.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term) || o.phone.includes(term) || o.email.includes(term))
    );
  }, [orders, tab, q]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const columns = [
    {
      key: 'orderNo', header: 'Order', primary: true,
      render: (o) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">{o.orderNo}</span>
          {o.kind === 'plan' && <Badge tone="blue">Plan</Badge>}
          {o.kind === 'shop' && <Badge tone="gray">Shop</Badge>}
          <span className="text-slate-500 md:hidden">· {o.customerName}</span>
        </span>
      ),
    },
    { key: 'date', header: 'Placed', render: (o) => <span title={new Date(o.createdAt).toLocaleString('en-GB')}>{timeAgo(o.createdAt)}</span> },
    { key: 'customer', header: 'Customer', hideOnMobile: true, render: (o) => <span><span className="block text-slate-900">{o.customerName}</span><span className="block text-xs text-slate-500">{o.phone}</span></span> },
    { key: 'items', header: 'Items', align: 'right', render: (o) => o.items.reduce((n, i) => n + i.qty, 0) },
    { key: 'total', header: 'Total', align: 'right', render: (o) => <span className="font-medium text-slate-900">{formatPrice(o.total)}</span> },
    { key: 'status', header: 'Status', render: (o) => <Badge tone={ORDER_STATUS[o.status][0]}>{ORDER_STATUS[o.status][1]}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Orders" description="Orders from the website — Plan (Start → Checkout) and Shop (cart → Checkout). Call the customer to confirm, then mark it completed." />

      <Card bodyClassName="p-0">
        <div role="tablist" aria-label="Order status" className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => { setTab(t); setPage(1); }}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap',
                tab === t ? 'border-amber-500 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              {t === 'all' ? 'All' : ORDER_STATUS[t][1]} <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="border-b border-slate-200 p-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search order no., customer, phone or email" label="Search orders" className="max-w-lg" />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption="Orders"
          onRowClick={(o) => router.push(href(`/orders/${o.id}`))}
          empty={<EmptyState icon="cart" title={orders.length ? 'No orders match' : 'No orders yet'} description={orders.length ? 'Try another tab or search.' : undefined} />}
        />
        <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Card>
    </>
  );
}
