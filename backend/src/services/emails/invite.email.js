// Admin invite email (English + Bangla). The link contains the secret admin path —
// it only goes to the invited person's email address.
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function inviteEmail({ name, inviterName, url, hours = 72, role = 'admin' }) {
  const roleText = role === 'super_admin' ? 'super admin' : 'admin';
  const subject = 'You’re invited to the StarlinkBD admin panel';
  const text = [
    `Hi ${name},`,
    '',
    `${inviterName} invited you to the StarlinkBD admin panel as ${roleText}.`,
    'Open this link to set your password (it works once and expires in ' + hours + ' hours):',
    '',
    url,
    '',
    'If you weren’t expecting this, ignore this email.',
    '',
    `${inviterName} আপনাকে StarlinkBD অ্যাডমিন প্যানেলে আমন্ত্রণ জানিয়েছেন। পাসওয়ার্ড সেট করতে উপরের লিংকটি খুলুন।`,
    '',
    '— StarlinkBD',
  ].join('\n');

  const html = `<!doctype html>
<html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:14px;overflow:hidden">
      <tr><td style="background:#0a1019;padding:20px 28px;color:#fff;font-weight:700;letter-spacing:.3em">STARLINK <span style="color:#f5b94a;letter-spacing:0">ADMIN</span></td></tr>
      <tr><td style="padding:28px">
        <p style="margin:0 0 12px">Hi ${escape(name)},</p>
        <p style="margin:0 0 20px;color:#334155">${escape(inviterName)} invited you to the StarlinkBD admin panel as <b>${roleText}</b>.</p>
        <p style="margin:0 0 20px;text-align:center"><a href="${escape(url)}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#f5b94a;color:#1a1204;font-weight:700;text-decoration:none">Set your password</a></p>
        <p style="margin:0 0 20px;color:#64748b;font-size:14px">The link works once and expires in ${hours} hours. If you weren’t expecting this, ignore this email.</p>
        <p style="margin:0;padding-top:16px;border-top:1px solid #e2e8f0;color:#334155;font-size:14px">${escape(inviterName)} আপনাকে StarlinkBD অ্যাডমিন প্যানেলে আমন্ত্রণ জানিয়েছেন। পাসওয়ার্ড সেট করতে উপরের বোতামে চাপুন।</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject, text, html };
}
