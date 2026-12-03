'use client';

import Link from 'next/link';
import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import { Badge, Card, EmptyState, PageHeader, Skeleton, Alert } from '@/admin/components/ui/Display';
import { ConfirmDialog } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useCustomer, setCustomerStatus } from '@/shared/services/opsService';
import { ORDER_STATUS, REQUEST_STATUS, useDates } from '@/admin/config/statuses';
import { formatPrice } from '@/shared/utils/format';
import { initials } from '@/shared/utils/initials';
import { useT } from '@/shared/i18n/createI18n';

export default function CustomerDetail({ id }) {
  const href = useAdminHref();
  const toast = useToast();
  const { customer: c, orders = [], requests = [], ready } = useCustomer(id);
  const [confirm, setConfirm] = useState(false);
  const t = useT();
  const { ago, date } = useDates();

  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  if (!c) {
    return (
      <Card bodyClassName="p-0">
        <EmptyState icon="users" title={t('Customer not found')} action={<Button href={href('/customers')} variant="secondary">{t('Back to customers')}</Button>} />
      </Card>
    );
  }
  const blocked = c.status === 'blocked';

  return (
    <>
      <Link href={href('/customers')} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <Icon name="chevronLeft" size={16} /> {t('Customers')}
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{initials(c.name)}</span>
            {c.name}
            {blocked ? <Badge tone="red">{t('Blocked')}</Badge> : <Badge tone="green">{t('Active')}</Badge>}
          </span>
        }
        description={t('Customer since {date}', { date: date(c.createdAt) })}
        actions={
          <Button variant="secondary" icon={blocked ? 'check' : 'lock'} className={blocked ? undefined : 'text-red-600'} onClick={() => setConfirm(true)}>
            {blocked ? t('Unblock customer') : t('Block customer')}
          </Button>
        }
      />

      {blocked && <Alert tone="warning" className="mb-6">{t('This customer can’t sign in to the website.')}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card title={t('Profile')}>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-slate-500">{t('Email')}</dt><dd className="font-medium break-all text-slate-900">{c.email} {!c.emailVerified && <Badge tone="amber" className="ml-1">{t('Not verified')}</Badge>}</dd></div>
            <div><dt className="text-slate-500">{t('Phone')}</dt><dd className="font-medium text-slate-900">{c.phone || '—'}</dd></div>
            <div><dt className="text-slate-500">{t('District')}</dt><dd className="text-slate-800">{c.district || '—'}</dd></div>
            <div><dt className="text-slate-500">{t('Last sign-in')}</dt><dd className="text-slate-800">{c.lastLoginAt ? ago(c.lastLoginAt) : t('Never')}</dd></div>
            <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3">
              <div><dt className="text-slate-500">{t('Orders')}</dt><dd className="text-xl font-bold text-slate-900">{c.orderCount}</dd></div>
              <div><dt className="text-slate-500">{t('Total spent')}</dt><dd className="text-xl font-bold text-slate-900">{formatPrice(c.totalSpent)}</dd></div>
            </div>
          </dl>
        </Card>

        <div className="space-y-6">
          <Card title={t('Orders')} bodyClassName="p-0">
            {orders.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{t('No orders yet.')}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={href(`/orders/${o.id}`)} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{o.orderNo}</span>
                        <span className="block text-sm text-slate-500">{date(o.createdAt)} · {formatPrice(o.total)}</span>
                      </span>
                      <Badge tone={ORDER_STATUS[o.status][0]}>{t(ORDER_STATUS[o.status][1])}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title={t('Support requests')} bodyClassName="p-0">
            {requests.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{t('No support requests.')}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <li key={r.id}>
                    <Link href={`${href('/requests')}?open=${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-slate-800">{r.message || t('No message')}</span>
                        <span className="block text-sm text-slate-500">{ago(r.createdAt)}</span>
                      </span>
                      <Badge tone={REQUEST_STATUS.support[r.status][0]}>{t(REQUEST_STATUS.support[r.status][1])}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone={blocked ? 'primary' : 'danger'}
        title={blocked ? t('Unblock {name}?', { name: c.name }) : t('Block {name}?', { name: c.name })}
        message={blocked ? t('They will be able to sign in again.') : t('They won’t be able to sign in to the website. Their orders are kept.')}
        confirmLabel={blocked ? t('Unblock') : t('Block customer')}
        onConfirm={async () => {
          await setCustomerStatus(c.id, blocked ? 'active' : 'blocked');
          toast({ title: blocked ? 'Customer unblocked' : 'Customer blocked', description: c.name });
        }}
      />
    </>
  );
}
