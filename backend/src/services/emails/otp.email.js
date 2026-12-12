// One-time code email (English + Bangla in the same message).
// purpose: 'verify_email' | 'reset_password' | 'admin_login' | 'admin_reset'
// Used by the auth steps (backend.md Step 5 / Step 7):
//   await sendMail({ to, ...otpEmail({ code, purpose, name, minutes: 10 }) })
const COPY = {
  verify_email: {
    subject: 'Your StarlinkBD verification code',
    en: 'Use this code to verify your email and finish creating your account.',
    bn: 'আপনার ইমেইল যাচাই করে অ্যাকাউন্ট তৈরি শেষ করতে এই কোডটি ব্যবহার করুন।',
  },
  reset_password: {
    subject: 'Your StarlinkBD password reset code',
    en: 'Use this code to reset your password.',
    bn: 'পাসওয়ার্ড রিসেট করতে এই কোডটি ব্যবহার করুন।',
  },
  admin_login: {
    subject: 'StarlinkBD admin sign-in code',
    en: 'Use this code to finish signing in to the admin panel.',
    bn: 'অ্যাডমিন প্যানেলে সাইন ইন শেষ করতে এই কোডটি ব্যবহার করুন।',
  },
  admin_reset: {
    subject: 'StarlinkBD admin password reset code',
    en: 'Use this code to reset your admin password.',
    bn: 'অ্যাডমিন পাসওয়ার্ড রিসেট করতে এই কোডটি ব্যবহার করুন।',
  },
};

const bnNum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function otpEmail({ code, purpose = 'verify_email', name = '', minutes = 10 }) {
  const c = COPY[purpose] ?? COPY.verify_email;
  const hello = name ? `Hi ${name},` : 'Hello,';
  const text = [
    hello,
    '',
    c.en,
    '',
    `    ${code}`,
    '',
    `The code expires in ${minutes} minutes. If you didn't ask for it, you can ignore this email.`,
    '',
    c.bn,
    `কোডটি ${bnNum(minutes)} মিনিট পর বাতিল হয়ে যাবে।`,
    '',
    '— StarlinkBD',
  ].join('\n');

  const html = `<!doctype html>
<html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden">
        <tr><td style="background:#0a1019;padding:20px 28px;color:#ffffff;font-weight:700;letter-spacing:.3em">STARLINK <span style="color:#f5b94a;letter-spacing:0;font-weight:600">BD</span></td></tr>
        <tr><td style="padding:28px">
          <p style="margin:0 0 12px">${escape(hello)}</p>
          <p style="margin:0 0 20px;color:#334155">${escape(c.en)}</p>
          <p style="margin:0 0 20px;text-align:center">
            <span style="display:inline-block;padding:14px 22px;border-radius:10px;background:#fff7e6;border:1px solid #f5b94a;font-size:30px;font-weight:700;letter-spacing:.35em;font-family:Consolas,Menlo,monospace">${escape(code)}</span>
          </p>
          <p style="margin:0 0 20px;color:#64748b;font-size:14px">The code expires in ${minutes} minutes. If you didn't ask for it, you can ignore this email.</p>
          <p style="margin:0;padding-top:16px;border-top:1px solid #e2e8f0;color:#334155;font-size:14px">${escape(c.bn)}<br>কোডটি ${bnNum(minutes)} মিনিট পর বাতিল হয়ে যাবে।</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject: c.subject, text, html };
}
