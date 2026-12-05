'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import DataTable from '@/admin/components/ui/DataTable';
import Pagination from '@/admin/components/ui/Pagination';
import { Badge, Card, EmptyState, PageHeader } from '@/admin/components/ui/Display';
import { SearchInput } from '@/admin/components/ui/Controls';
import { Select } from '@/admin/components/ui/Field';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useCustomers } from '@/shared/services/opsService';
import { useDates } from '@/admin/config/statuses';
import { formatPrice } from '@/shared/utils/format';
import { initials } from '@/shared/utils/initials';
import { useT } from '@/shared/i18n/createI18n';

const PAGE_SIZE = 10;

export default function CustomersList() {
  const router = useRouter();
  const href = useAdminHref();
  const { customers, ready } = useCustomers();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const t = useT();
  const { ago } = useDates();

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return customers.filter(
      (c) =>
        (status === 'all' || (status === 'unverified' ? !c.emailVerified : c.status === status)) &&
        (!term || c.name.toLowerCase().includes(term) || c.email.includes(term) || c.phone.includes(term))
    );
  }, [customers, q, status]);
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const columns = [
    {
      key: 'name', header: t('Customer'), primary: true,
      render: (c) => (
        <span className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">{initials(c.name)}</span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-slate-900">{c.name}</span>
            <span className="block truncate text-xs text-slate-500">{c.email}</span>
          </span>
        </span>
      ),
    },
    { key: 'phone', header: t('Phone'), render: (c) => c.phone || '—' },
    { key: 'orders', header: t('Orders'), align: 'right', render: (c) => c.orderCount },
    { key: 'spent', header: t('Spent'), align: 'right', render: (c) => formatPrice(c.totalSpent) },
    { key: 'joined', header: t('Joined'), render: (c) => ago(c.createdAt) },
    {
      key: 'status', header: t('Status'),
      render: (c) => (
        <span className="inline-flex flex-wrap gap-1">
          {c.status === 'blocked' ? <Badge tone="red">{t('Blocked')}</Badge> : <Badge tone="green">{t('Active')}</Badge>}
          {!c.emailVerified && <Badge tone="amber">{t('Email not verified')}</Badge>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('Customers')} description={t('People who registered on the website.')} />
      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('Search name, email or phone')} label={t('Search customers')} />
          <Select id="cust-status" aria-label={t('Status')} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={[{ value: 'all', label: t('All customers') }, { value: 'active', label: t('Active') }, { value: 'blocked', label: t('Blocked') }, { value: 'unverified', label: t('Email not verified') }]} />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption={t('Customers')}
          onRowClick={(c) => router.push(href(`/customers/${c.id}`))}
          empty={<EmptyState icon="users" title={customers.length ? t('No customers match') : t('No customers yet')} />}
        />
        <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Card>
    </>
  );
}
