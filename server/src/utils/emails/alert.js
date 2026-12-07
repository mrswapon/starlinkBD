// Team alert email + SMS: new order / support request / price check.
// The email links into the admin panel (secret path) — it only goes to the team
// addresses in Admin → Alerts. The SMS has no link.
const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const LABEL = { order: 'New order', request: 'New support request', priceCheck: 'New price check' };

export function alertEmail({ type, title, detail, url }) {
  const label = LABEL[type] ?? 'New alert';
  const subject = `${label}: ${title}${type === 'order' && detail ? ` · ${detail.split(' · ')[0]}` : ''}`;
  const text = [`${label}`, '', title, detail, '', url ? `Open it in the admin panel: ${url}` : '', '', '— StarlinkBD alerts'].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  const html = `<!doctype html>
<html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:14px;overflow:hidden">
      <tr><td style="background:#0a1019;padding:16px 24px;color:#f5b94a;font-weight:700;font-size:13px;letter-spacing:.2em;text-transform:uppercase">${escape(label)}</td></tr>
      <tr><td style="padding:24px">
        <p style="margin:0 0 6px;font-size:18px;font-weight:700">${escape(title)}</p>
        <p style="margin:0 0 20px;color:#475569">${escape(detail)}</p>
        ${url ? `<a href="${escape(url)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#0f172a;color:#fff;font-weight:600;text-decoration:none">Open in the admin panel</a>` : ''}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject, text, html };
}

export function alertSms({ type, title, detail }) {
  return `StarlinkBD: ${LABEL[type] ?? 'New alert'} — ${title}${detail ? `, ${detail}` : ''}. Check the admin panel.`.slice(0, 300);
}
