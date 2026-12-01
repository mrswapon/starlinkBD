'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/admin/components/ui/Button';
import { Input, PasswordInput } from '@/admin/components/ui/Field';
import { Card, PageHeader, Badge } from '@/admin/components/ui/Display';
import { useToast } from '@/admin/components/ui/Toast';
import { useAdminAuth, ROLE_LABELS } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { changePassword } from '@/admin/auth/adminAuthService';
import { ADMIN_MIN_PASSWORD } from '@/admin/config/adminConfig';

export default function AccountView() {
  const { admin, updateProfile, logout } = useAdminAuth();
  const toast = useToast();
  const router = useRouter();
  const href = useAdminHref();
  const [name, setName] = useState(admin?.name ?? '');
  const [nameErr, setNameErr] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErr, setPwErr] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  if (!admin) return null;

  async function saveName(e) {
    e.preventDefault();
    setSavingName(true);
    try {
      await updateProfile({ name });
      toast({ title: 'Name updated' });
    } catch (err) {
      setNameErr(err.message);
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (pw.next !== pw.confirm) return setPwErr({ confirm: 'Passwords do not match.' });
    setSavingPw(true);
    try {
      await changePassword(pw);
      setPw({ current: '', next: '', confirm: '' });
      toast({ title: 'Password changed', description: 'Use it next time you sign in.' });
    } catch (err) {
      // adminAuthService marks the field in err.code ('current' | 'next')
      setPwErr(['current', 'next'].includes(err.code) ? { [err.code]: err.message } : { current: err.message });
    } finally {
      setSavingPw(false);
    }
  }

  const setP = (k) => (e) => { setPw((p) => ({ ...p, [k]: e.target.value })); setPwErr({}); };

  return (
    <>
      <PageHeader title="My account" description="Your profile and password." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <form onSubmit={saveName} className="space-y-5">
            <Input id="acc-name" label="Name" value={name} onChange={(e) => { setName(e.target.value); setNameErr(''); }} error={nameErr} maxLength={80} />
            <div className="text-sm">
              <p className="text-slate-500">Email</p>
              <p className="font-medium text-slate-900">{admin.email}</p>
              <p className="mt-3 text-slate-500">Role</p>
              <Badge tone="amber">{ROLE_LABELS[admin.role]}</Badge>
            </div>
            <Button type="submit" loading={savingName} disabled={name.trim() === admin.name}>Save name</Button>
          </form>
        </Card>

        <Card title="Change password">
          <form onSubmit={savePassword} noValidate className="space-y-5">
            <PasswordInput id="acc-current" label="Current password" autoComplete="current-password" value={pw.current} onChange={setP('current')} error={pwErr.current} />
            <PasswordInput id="acc-next" label="New password" autoComplete="new-password" value={pw.next} onChange={setP('next')} error={pwErr.next} hint={`At least ${ADMIN_MIN_PASSWORD} characters, with letters and a number.`} />
            <PasswordInput id="acc-confirm" label="Confirm new password" autoComplete="new-password" value={pw.confirm} onChange={setP('confirm')} error={pwErr.confirm} />
            <Button type="submit" loading={savingPw} disabled={!pw.current || !pw.next}>Change password</Button>
          </form>
        </Card>

        <Card title="Sign out" className="lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">Sign out of this device. (Signing out of all devices at once comes with the backend in Phase 4.)</p>
            <Button variant="secondary" icon="logout" onClick={async () => { await logout(); router.replace(href('/login')); }}>Sign out</Button>
          </div>
        </Card>
      </div>
    </>
  );
}
