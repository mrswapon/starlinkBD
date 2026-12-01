'use client';

import Link from 'next/link';
import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import { Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { ConfirmDialog, Modal } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import { inputClass } from '@/admin/components/ui/Field';
import Notes from './Notes';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useOrder, nextStatuses, updateOrderStatus, setPaymentStatus, addOrderNote, ORDER_FLOW } from '@/shared/services/opsService';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } from '@/admin/config/statuses';
import { formatPrice, formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

const ACTION_LABEL = { confirmed: 'Confirm order', shipped: 'Mark as shipped', delivered: 'Mark as delivered', installed: 'Mark as installed', cancelled: 'Cancel order' };

export default function OrderDetail({ id }) {
  const href = useAdminHref();
  const toast = useToast();
  const { order, ready } = useOrder(id);
  const [pending, setPending] = useState(null); // status awaiting confirmation
  const [note, setNote] = useState('');
  const [busyPay, setBusyPay] = useState(false);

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
  const flow = ORDER_FLOW.filter((s) => s !== 'installed' || order.installation);
  const reached = (s) => order.statusHistory.some((h) => h.status === s);

  async function changeStatus() {
    await updateOrderStatus(order.id, pending, note);
    toast({ title: `Order ${ORDER_STATUS[pending][1].toLowerCase()}`, description: order.orderNo });
    setPending(null);
    setNote('');
  }

  return (
    <>
      <Link href={href('/orders')} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <Icon name="chevronLeft" size={16} /> Orders
      </Link>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">Order {order.orderNo} <Badge tone={tone}>{label}</Badge></span>}
        description={`Placed ${formatDate(order.createdAt, true)} · ${PAYMENT_METHOD[order.paymentMethod]}`}
        actions={next.map((s) => (
          <Button key={s} variant={s === 'cancelled' ? 'secondary' : 'primary'} className={s === 'cancelled' ? 'text-red-600' : undefined} onClick={() => setPending(s)}>
            {ACTION_LABEL[s]}
          </Button>
        ))}
      />

      {/* Progress */}
      {order.status !== 'cancelled' && (
        <ol className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex" aria-label="Order progress">
          {flow.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2 text-sm">
              <span className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold', reached(s) ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400')}>
                {reached(s) ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={reached(s) ? 'font-medium text-slate-900' : 'text-slate-400'}>{ORDER_STATUS[s][1]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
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
              <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Installation</dt><dd>{order.installation ? formatPrice(order.installationFee) : 'Not requested'}</dd></div>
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
            <p className="text-sm text-slate-600">{order.phone}</p>
            <p className="text-sm break-all text-slate-600">{order.email}</p>
            <p className="mt-3 text-sm font-medium text-slate-700">Delivery address</p>
            <p className="text-sm text-slate-600">{order.address}</p>
            {order.customerId && (
              <Link href={href(`/customers/${order.customerId}`)} className="mt-3 inline-block text-sm font-semibold text-amber-700 hover:underline">View customer →</Link>
            )}
          </Card>

          <Card title="Payment">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">{PAYMENT_METHOD[order.paymentMethod]}</span>
              <Badge tone={PAYMENT_STATUS[order.paymentStatus][0]}>{PAYMENT_STATUS[order.paymentStatus][1]}</Badge>
            </div>
            {order.status !== 'cancelled' && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-4"
                loading={busyPay}
                onClick={async () => {
                  setBusyPay(true);
                  await setPaymentStatus(order.id, order.paymentStatus === 'paid' ? 'unpaid' : 'paid');
                  setBusyPay(false);
                  toast({ title: order.paymentStatus === 'paid' ? 'Marked as unpaid' : 'Marked as paid', description: order.orderNo });
                }}
              >
                {order.paymentStatus === 'paid' ? 'Mark as unpaid' : 'Mark as paid'}
              </Button>
            )}
          </Card>

          <Card title="Internal notes">
            <Notes notes={order.notes} onAdd={(t) => addOrderNote(order.id, t)} />
          </Card>
        </div>
      </div>

      {pending === 'cancelled' ? (
        <ConfirmDialog
          open
          onClose={() => setPending(null)}
          title={`Cancel order ${order.orderNo}?`}
          message="The customer’s items go back into stock. A cancelled order can’t be reopened."
          confirmLabel="Cancel order"
          onConfirm={changeStatus}
        />
      ) : (
        <Modal
          open={!!pending}
          onClose={() => setPending(null)}
          title={pending ? `${ACTION_LABEL[pending]}?` : ''}
          description={pending ? `${order.orderNo} will move from ${label} to ${ORDER_STATUS[pending][1]}.` : ''}
          size="sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setPending(null)}>Back</Button>
              <StatusConfirm onConfirm={changeStatus} label={pending ? ACTION_LABEL[pending] : ''} />
            </>
          }
        >
          <label htmlFor="status-note" className="mb-1.5 block text-sm font-medium text-slate-700">Note (optional)</label>
          <textarea id="status-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Courier tracking number" className={cn(inputClass(), 'resize-y')} />
        </Modal>
      )}
    </>
  );
}

function StatusConfirm({ onConfirm, label }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onConfirm();
        } finally {
          setBusy(false);
        }
      }}
    >
      {label}
    </Button>
  );
}
