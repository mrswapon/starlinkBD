// Checks the connections in backend/.env:
//   npm run check                      → MongoDB + SMTP login
//   npm run check -- you@example.com   → also sends a test OTP email there
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { verifyMail, sendMail, closeMail } from '../services/mailer.js';
import { otpEmail } from '../services/emails/otp.email.js';

const to = process.argv[2];
let failed = false;

// MongoDB — never prints the password
try {
  const conn = await mongoose.connect(config.mongoUri, { ...config.mongoOptions, serverSelectionTimeoutMS: 8000 });
  await conn.connection.db.admin().ping();
  const { host, name } = conn.connection;
  console.log(`✔ MongoDB connected — host ${host}, database "${name}"`);
  if (name === 'test') console.log('  ! database name is "test": add /starlinkbd before the ? in MONGO_URI');
} catch (err) {
  failed = true;
  console.log(`✖ MongoDB: ${err.message}`);
  console.log('  → Check MONGO_URI. Atlas: Network Access must allow your IP; special characters in the password must be URL-encoded.');
} finally {
  await mongoose.disconnect().catch(() => {});
}

// SMTP
try {
  const res = await verifyMail();
  if (res.ok) console.log(`✔ SMTP login OK — ${config.mail.host}:${config.mail.port} (${config.mail.secure ? 'TLS' : 'STARTTLS'}) as ${config.mail.user}`);
  else console.log(`• SMTP: ${res.reason}`);
  if (to) {
    const info = await sendMail({ to, ...otpEmail({ code: '482913', purpose: 'verify_email', name: 'Test' }) });
    console.log(info.logged ? '• test email printed in the log (SMTP not set)' : `✔ test OTP email sent to ${to} — check the inbox (and spam)`);
  }
} catch (err) {
  failed = true;
  console.log(`✖ SMTP: ${err.message}`);
  if (/Invalid login|535|auth/i.test(err.message)) console.log('  → Wrong SMTP_USER / SMTP_PASS. Gmail needs an App Password (not your normal password).');
  if (/ETIMEDOUT|ECONNREFUSED|ESOCKET|greeting/i.test(err.message)) console.log('  → Check SMTP_HOST / SMTP_PORT / SMTP_SECURE (465 = true, 587 = false).');
} finally {
  closeMail();
}

process.exit(failed ? 1 : 0);
