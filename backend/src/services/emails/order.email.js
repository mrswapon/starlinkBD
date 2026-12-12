// Customer order emails (English + Bangla): received, confirmed, completed, cancelled.
// The link goes to the customer's own order page (never the admin panel).
const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tk = (n) => `৳ ${new Intl.NumberFormat('en-IN').format(n ?? 0)}`;

const COPY = {
  pending: {
    subject: (no) => `We received your order ${no}`,
    en: 'Thank you! We received your order. Our team will call you soon to confirm it — nothing is charged on the website.',
    bn: 'ধন্যবাদ! আমরা আপনার অর্ডার পেয়েছি। নিশ্চিত করতে আমাদের টিম শীঘ্রই আপনাকে কল করবে।',
  },
  confirmed: {
    subject: (no) => `Your order ${no} is confirmed`,
    en: 'Good news — our team confirmed your order. We’ll keep you updated about delivery and installation.',
    bn: 'সুখবর — আমাদের টিম আপনার অর্ডার নিশ্চিত করেছে। ডেলিভারি ও ইনস্টলেশন সম্পর্কে আমরা জানাতে থাকব।',
  },
  completed: {
    subject: (no) => `Your order ${no} is complete`,
    en: 'Your order is complete. Thank you for choosing StarlinkBD!',
    bn: 'আপনার অর্ডার সম্পন্ন হয়েছে। StarlinkBD বেছে নেওয়ার জন্য ধন্যবাদ!',
  },
  cancelled: {
    subject: (no) => `Your order ${no} was cancelled`,
    en: 'Your order was cancelled.',
    bn: 'আপনার অর্ডার বাতিল করা হয়েছে।',
  },
};

// order: the Order document; appUrl: website base; supportPhone: from site settings
export function orderEmail({ order, status, appUrl, supportPhone = '' }) {
  const c = COPY[status] ?? COPY.pending;
  const url = `${String(appUrl).replace(/\/$/, '')}/orders/${order._id}`;
  const name = String(order.customerName ?? '').split(' ')[0] || 'there';
  const reason = status === 'cancelled' && order.cancelReason ? order.cancelReason : '';
  const items = (order.items ?? []).map((it) => `${it.name} × ${it.qty} — ${tk(it.price * it.qty)}`);
  const monthly = order.monthly ? `Monthly: ${order.monthly.plan} ${order.monthly.service == null ? '(price on call)' : tk(order.monthly.service)}${order.monthly.kit ? ` + kit ${tk(order.monthly.kit)}` : ''} per ${order.monthly.period === 'year' ? 'year' : 'month'}` : '';

  const text = [
    `Hi ${name},`,
    '',
    c.en,
    reason ? `Reason: ${reason}` : '',
    '',
    `Order ${order.orderNo}`,
    ...items,
    `Delivery: ${tk(order.deliveryFee)}`,
    `Total: ${tk(order.total)}`,
    monthly,
    '',
    `See your order: ${url}`,
    supportPhone ? `Questions? Call ${supportPhone}.` : '',
    '',
    c.bn,
    '',
    '— StarlinkBD',
  ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');

  const rows = (order.items ?? []).map((it) => `<tr><td style="padding:6px 0;color:#334155">${escape(it.name)} × ${it.qty}</td><td style="padding:6px 0;text-align:right;white-space:nowrap">${tk(it.price * it.qty)}</td></tr>`).join('');
  const html = `<!doctype html>
<html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:14px;overflow:hidden">
      <tr><td style="background:#0a1019;padding:20px 28px;color:#fff;font-weight:700;letter-spacing:.3em">STARLINK <span style="color:#f5b94a;letter-spacing:0">BD</span></td></tr>
      <tr><td style="padding:28px">
        <p style="margin:0 0 12px">Hi ${escape(name)},</p>
        <p style="margin:0 0 ${reason ? 8 : 20}px;color:#334155">${escape(c.en)}</p>
        ${reason ? `<p style="margin:0 0 20px;padding:10px 12px;border-radius:8px;background:#fef2f2;color:#991b1b">Reason: ${escape(reason)}</p>` : ''}
        <p style="margin:0 0 6px;font-weight:700">Order ${escape(order.orderNo)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #e2e8f0">
          ${rows}
          <tr><td style="padding:6px 0;color:#334155">Delivery</td><td style="padding:6px 0;text-align:right">${tk(order.deliveryFee)}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700;border-top:1px solid #e2e8f0">Total</td><td style="padding:8px 0;text-align:right;font-weight:700;border-top:1px solid #e2e8f0">${tk(order.total)}</td></tr>
        </table>
        ${monthly ? `<p style="margin:10px 0 0;color:#64748b;font-size:13px">${escape(monthly)}</p>` : ''}
        <p style="margin:24px 0;text-align:center"><a href="${escape(url)}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#f5b94a;color:#1a1204;font-weight:700;text-decoration:none">See your order</a></p>
        ${supportPhone ? `<p style="margin:0 0 16px;color:#64748b;font-size:14px">Questions? Call ${escape(supportPhone)}.</p>` : ''}
        <p style="margin:0;padding-top:16px;border-top:1px solid #e2e8f0;color:#334155;font-size:14px">${escape(c.bn)}</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject: c.subject(order.orderNo), text, html };
}

// Short customer SMS (no links): confirmed / cancelled
export function orderSms(order, status) {
  if (status === 'confirmed') return `StarlinkBD: Your order ${order.orderNo} is confirmed. We'll call you about delivery.`;
  if (status === 'cancelled') return `StarlinkBD: Your order ${order.orderNo} was cancelled.${order.cancelReason ? ` Reason: ${order.cancelReason}` : ''}`.slice(0, 300);
  return null;
}
