'use client';

import Link from 'next/link';
import Icon from '@/admin/components/ui/Icon';
import Button from '@/admin/components/ui/Button';
import { Badge, Card, PageHeader, Skeleton, EmptyState } from '@/admin/components/ui/Display';
import SalesChart from '@/admin/components/ops/SalesChart';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useDashboard } from '@/shared/services/opsService';
import { ORDER_STATUS, REQUEST_STATUS, timeAgo } from '@/admin/config/statuses';
import { formatPrice } from '@/shared/utils/format';

function Kpi({ label, value, icon, sub, href }) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Icon name={icon} size={18} /></span>
      </div>
      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="block h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-amber-300">{body}</Link>
      ) : (
        <div className="h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm">{body}</div>
      )}
    </li>
  );
}

export default function DashboardPreview() {
  const { admin } = useAdminAuth();
  const href = useAdminHref();
  const d = useDashboard();

  if (!d.ready) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const change = d.revenuePrevMonthToDate ? Math.round(((d.revenueMonth - d.revenuePrevMonthToDate) / d.revenuePrevMonthToDate) * 100) : null;
  const total14 = d.days.reduce((s, x) => s + x.revenue, 0);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${admin?.name ?? ''}`}
        description="Here’s what’s happening on the StarlinkBD website."
        actions={<Button href={href('/products/new')} icon="plus">Add product</Button>}
      />

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Orders today" icon="cart" value={d.ordersToday} sub={`${d.pendingOrders} pending in total`} href={href('/orders')} />
        <Kpi
          label="Revenue this month"
          icon="money"
          value={formatPrice(d.revenueMonth)}
          sub={change === null ? 'Excludes cancelled orders' : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}% vs same days last month`}
        />
        <Kpi label="New customers" icon="users" value={d.newCustomers30d} sub="Last 30 days" href={href('/customers')} />
        <Kpi label="Open requests" icon="inbox" value={d.openSupport + d.newCoverage} sub={`${d.openSupport} support · ${d.newCoverage} coverage`} href={href('/requests')} />
      </ul>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Revenue, last 14 days" description={`${formatPrice(total14)} from ${d.days.reduce((s, x) => s + x.orders, 0)} orders (excludes cancelled)`}>
          <SalesChart days={d.days} />
        </Card>

        <Card title="Low stock" description="Published products with fewer than 5 left." bodyClassName="p-0">
          {d.lowStock.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">All products are well stocked.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {d.lowStock.map((p) => (
                <li key={p.id}>
                  <Link href={href(`/products/${p.id}`)} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="font-medium text-slate-800">{p.name}</span>
                    {p.stockQty === 0 ? <Badge tone="red">Out of stock</Badge> : <Badge tone="amber">{p.stockQty} left</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent orders" actions={<Link href={href('/orders')} className="text-sm font-semibold text-amber-700 hover:underline">View all</Link>} bodyClassName="p-0">
          {d.recentOrders.length === 0 ? (
            <EmptyState icon="cart" title="No orders yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {d.recentOrders.map((o) => {
                const [tone, label] = ORDER_STATUS[o.status];
                return (
                  <li key={o.id}>
                    <Link href={href(`/orders/${o.id}`)} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{o.orderNo} · {o.customerName}</span>
                        <span className="block text-sm text-slate-500">{timeAgo(o.createdAt)} · {formatPrice(o.total)}</span>
                      </span>
                      <Badge tone={tone}>{label}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Open support requests" actions={<Link href={href('/requests')} className="text-sm font-semibold text-amber-700 hover:underline">View all</Link>} bodyClassName="p-0">
          {d.openRequests.length === 0 ? (
            <EmptyState icon="inbox" title="No open requests" description="You’re all caught up." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {d.openRequests.map((r) => {
                const [tone, label] = REQUEST_STATUS.support[r.status];
                return (
                  <li key={r.id}>
                    <Link href={`${href('/requests')}?open=${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{r.name} · {r.location}</span>
                        <span className="block truncate text-sm text-slate-500">{r.message || 'No message'}</span>
                      </span>
                      <Badge tone={tone}>{label}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
