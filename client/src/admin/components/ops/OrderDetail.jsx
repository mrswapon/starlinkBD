'use client';

import Link from 'next/link';
import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { ConfirmDialog, Modal } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import { inputClass, Select } from '@/admin/components/ui/Field';
import Notes from './Notes';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useOrder, nextStatuses, updateOrderStatus, addOrderNote } from '@/shared/services/opsService';
import { ORDER_STATUS } from '@/admin/config/statuses';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

// Orders are handled by phone: confirm after calling, complete when done (no delivery/payment tracking)
const ACTION_LABEL = { confirmed: 'Confirm order', completed: 'Mark as completed', cancelled: 'Cancel order' };

export default function OrderDetail({ id }) {
  const href = useAdminHref();
  const toast = useToast();
  const { order, ready } = useOrder(id);
  const [pending, setPending] = useState(null); // status awaiting a Yes/No

  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  if (!order) {
    return (
      <Card bodyClassName="p-0">
        <EmptyState icon="cart" title="Order not found" action={<Button href={href('/orders')} variant="secondary">Back to orders</Button>} />
      </Card>
    );
  }

  const [tone, label] = ORDER_STATUS[order.status];
  const next = nextStatuses(order);
  const tel = order.phone.replace(/[^\d+]/g, '');

  async function changeStatus(reason = '') {
    const status = pending;
    await updateOrderStatus(order.id, status, reason);
    toast({ title: `Order ${ORDER_STATUS[status][1].toLowerCase()}`, description: order.orderNo });
    setPending(null);
  }

  return (
    <>
      <Link href={href('/orders')} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <Icon name="chevronLeft" size={16} /> Orders
      </Link>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">Order {order.orderNo} <Badge tone={tone}>{label}</Badge></span>}
        description={`Placed ${formatDate(order.createdAt, true)} · ${order.customerName} · ${order.phone}`}
        actions={
          <>
            {order.status === 'pending' && <Button variant="secondary" icon="phone" href={`tel:${tel}`}>Call customer</Button>}
            {next.map((s) => (
              <Button key={s} variant={s === 'cancelled' ? 'secondary' : 'primary'} className={s === 'cancelled' ? 'text-red-600' : undefined} onClick={() => setPending(s)}>
                {ACTION_LABEL[s]}
              </Button>
            ))}
          </>
        }
      />

      {order.status === 'cancelled' && (
        <Alert tone="error" className="mb-6" title="This order was cancelled">
          {order.cancelReason ? <>Reason shown to the customer: “{order.cancelReason}”</> : 'No reason was given.'}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {order.monthly && (
            <Card title="Plan" description={`Ordered from the website’s Start flow${order.service ? ` · ${order.service === 'anywhere' ? 'Wherever you are (mobile)' : 'Home'}` : ''}`}>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Service plan</dt><dd className="font-medium text-slate-900">{order.monthly.plan} · {order.monthly.service === null ? 'Contact us' : `${formatPrice(order.monthly.service)}/${order.monthly.period === 'year' ? 'yr' : 'mo'}`}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Hardware rental</dt><dd className="text-slate-900">{formatPrice(order.monthly.kit)}/{order.monthly.period === 'year' ? 'yr' : 'mo'}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-slate-500">Recurring fees start on activation. Total below is what’s due today.</p>
            </Card>
          )}

          <Card title="Items" bodyClassName="p-0">
            <ul className="divide-y divide-slate-100">
              {order.items.map((it) => (
                <li key={it.productId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block font-medium text-slate-900">{it.name}</span>
                    <span className="block text-sm text-slate-500">{it.qty} × {formatPrice(it.price)}</span>
                  </span>
                  <span className="font-medium text-slate-900">{formatPrice(it.qty * it.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-slate-200 px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{order.kind ? 'Shipping & handling' : 'Delivery'}</dt><dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</dd></div>
              {order.kind !== 'plan' && order.kind !== 'shop' && <div className="flex justify-between"><dt className="text-slate-500">Installation</dt><dd>{order.installation ? formatPrice(order.installationFee) : 'Not requested'}</dd></div>}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </Card>

          <Card title="History">
            <ol className="relative space-y-4 border-l border-slate-200 pl-5">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full bg-amber-500 ring-4 ring-white" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-900">{ORDER_STATUS[h.status][1]}</p>
                  <p className="text-xs text-slate-500">{formatDate(h.at, true)} · {h.by}</p>
                  {h.note && <p className="mt-1 text-sm text-slate-600">“{h.note}”</p>}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium text-slate-900">{order.customerName}</p>
            <a href={`tel:${tel}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:underline">
              <Icon name="phone" size={15} /> {order.phone}
            </a>
            <p className="text-sm break-all text-slate-600">{order.email}</p>
            <p className="mt-3 text-sm font-medium text-slate-700">Shipping address</p>
            {order.shippingAddress ? (
              <address className="text-sm text-slate-600 not-italic">
                {[order.shippingAddress.line1, order.shippingAddress.line2, order.shippingAddress.line3].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}
                <span className="block">{order.shippingAddress.city}, {order.shippingAddress.district}{order.shippingAddress.postcode ? ` ${order.shippingAddress.postcode}` : ''}</span>
                <span className="block">{order.shippingAddress.country}</span>
              </address>
            ) : (
              <p className="text-sm text-slate-600">{order.address}</p>
            )}
            {order.customerId && (
              <Link href={href(`/customers/${order.customerId}`)} className="mt-3 inline-block text-sm font-semibold text-amber-700 hover:underline">View customer →</Link>
            )}
          </Card>

          <Card title="Internal notes">
            <Notes notes={order.notes} onAdd={(t) => addOrderNote(order.id, t)} />
          </Card>
        </div>
      </div>

      {/* Confirm / complete: a simple Yes / No */}
      <ConfirmDialog
        open={!!pending && pending !== 'cancelled'}
        onClose={() => setPending(null)}
        tone="primary"
        title={pending && pending !== 'cancelled' ? `${ACTION_LABEL[pending]}?` : ''}
        message={pending && pending !== 'cancelled' ? `${order.orderNo} will change from ${label} to ${ORDER_STATUS[pending][1]}.` : ''}
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() => changeStatus()}
      />

      {/* Cancel: optional reason, shown to the customer */}
      {pending === 'cancelled' && <CancelOrderModal order={order} onClose={() => setPending(null)} onCancel={(reason) => changeStatus(reason)} />}
    </>
  );
}

const CANCEL_REASONS = [
  'Customer asked to cancel',
  'Product out of stock',
  'Address outside our delivery area',
  'Could not reach the customer',
  'Payment not received',
];

function CancelOrderModal({ order, onClose, onCancel }) {
  const [preset, setPreset] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const reason = [preset, details.trim()].filter(Boolean).join(' — ');

  async function confirm() {
    setBusy(true);
    try {
      await onCancel(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={busy ? undefined : onClose}
      size="sm"
      title={`Cancel order ${order.orderNo}?`}
      description="The items go back into stock. A cancelled order can’t be reopened."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} data-autofocus>Keep order</Button>
          <Button variant="danger" onClick={confirm} loading={busy}>Cancel order</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          id="cancel-reason"
          label="Reason (optional)"
          placeholder="No reason"
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
          options={CANCEL_REASONS.map((r) => ({ value: r, label: r }))}
        />
        <div>
          <label htmlFor="cancel-details" className="mb-1.5 block text-sm font-medium text-slate-700">More details (optional)</label>
          <textarea id="cancel-details" rows={2} maxLength={200} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="e.g. We’ll restock next week" className={cn(inputClass(), 'resize-y')} />
        </div>
        <p className="flex gap-2 text-sm text-slate-500">
          <Icon name="info" size={16} className="mt-0.5 shrink-0" />
          {reason ? 'The customer will see this reason on their order.' : 'Without a reason, the customer only sees “Cancelled”.'}
        </p>
      </div>
    </Modal>
  );
}
