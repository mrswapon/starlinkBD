// SMTP mailer + OTP email template (no real SMTP needed).
import { describe, expect, it } from 'vitest';
import { otpEmail } from '../src/services/emails/otp.email.js';
import { sendMail, verifyMail } from '../src/services/mailer.js';

describe('Email', () => {
  it('OTP email has the code, the expiry and both languages', () => {
    const m = otpEmail({ code: '482913', purpose: 'reset_password', name: 'Nadia', minutes: 10 });
    expect(m.subject).toMatch(/password reset code/i);
    expect(m.text).toContain('482913');
    expect(m.text).toContain('10 minutes');
    expect(m.text).toContain('পাসওয়ার্ড');
    expect(m.html).toContain('482913');
  });

  it('escapes names in the HTML (no injection)', () => {
    const m = otpEmail({ code: '111111', name: '<script>x</script>' });
    expect(m.html).not.toContain('<script>');
    expect(m.html).toContain('&lt;script&gt;');
  });

  it('without SMTP_HOST, emails are logged instead of sent', async () => {
    expect((await verifyMail()).ok).toBe(false);
    const res = await sendMail({ to: 'a@b.com', subject: 'Hi', text: 'Code 123456' });
    expect(res.logged).toBe(true);
  });
});
