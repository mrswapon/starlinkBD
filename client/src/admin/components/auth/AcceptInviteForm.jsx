'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import AuthHeading from './AuthHeading';
import Button from '@/admin/components/ui/Button';
import { Input, PasswordInput } from '@/admin/components/ui/Field';
import { Alert } from '@/admin/components/ui/Display';
import { getInvite, acceptInvite } from '@/admin/auth/adminAuthService';
import { ADMIN_MIN_PASSWORD } from '@/admin/config/adminConfig';
import { ROLE_LABELS } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';

const noop = () => () => {};

// Invited admin sets their name + password, then signs in normally
export default function AcceptInviteForm({ token }) {
  const href = useAdminHref();
  // undefined on the server, then the invite (or null if invalid)
  // (compared as a string so React sees a stable value between renders)
  const raw = useSyncExternalStore(noop, () => JSON.stringify(getInvite(token)), () => undefined);
  const invite = useMemo(() => (raw === undefined ? undefined : JSON.parse(raw)), [raw]);
  const [name, setName] = useState(null);
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <>
        <AuthHeading icon="check" title="You’re all set">Your admin account is ready. Sign in with your email and new password.</AuthHeading>
        <Button href={href('/login')} size="lg" className="w-full">Go to sign in</Button>
      </>
    );
  }
  if (invite === undefined) return <div className="h-72 animate-pulse rounded-xl bg-slate-100" aria-label="Loading" />;
  if (!invite) {
    return (
      <>
        <AuthHeading icon="alert" title="Invite not valid">This invite link is invalid, already used, or has expired. Ask a super admin to send a new one.</AuthHeading>
        <Button href={href('/login')} variant="secondary" className="w-full">Back to sign in</Button>
      </>
    );
  }

  const displayName = name ?? invite.name;

  async function submit(e) {
    e.preventDefault();
    if (pw.password !== pw.confirm) return setErrors({ confirm: 'Passwords do not match.' });
    setBusy(true);
    try {
      await acceptInvite(token, { name: displayName, password: pw.password });
      setDone(true);
    } catch (err) {
      setErrors(err.code === 'password' ? { password: err.message } : { form: err.message });
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading icon="user" title="Set up your admin account">
        You’ve been invited as <span className="font-semibold text-slate-900">{ROLE_LABELS[invite.role]}</span> for {invite.email}.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <Input id="inv-name" label="Your name" value={displayName} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <PasswordInput id="inv-pw" label="Password" autoComplete="new-password" value={pw.password} onChange={(e) => { setPw((p) => ({ ...p, password: e.target.value })); setErrors({}); }} error={errors.password} hint={`At least ${ADMIN_MIN_PASSWORD} characters, with letters and a number.`} />
        <PasswordInput id="inv-confirm" label="Confirm password" autoComplete="new-password" value={pw.confirm} onChange={(e) => { setPw((p) => ({ ...p, confirm: e.target.value })); setErrors({}); }} error={errors.confirm} />
        <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
      </form>
    </>
  );
}
