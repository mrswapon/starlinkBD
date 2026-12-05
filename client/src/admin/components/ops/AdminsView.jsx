'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import DataTable from '@/admin/components/ui/DataTable';
import { Alert, Badge, Card, PageHeader } from '@/admin/components/ui/Display';
import { Input, Select } from '@/admin/components/ui/Field';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import { useAdminAuth, ROLE_LABELS } from '@/admin/auth/useAdminAuth';
import { useAdminBase } from '@/admin/context/AdminPathContext';
import { useAdmins, useAuditLogs, inviteAdmin, resendInvite, updateAdmin } from '@/shared/services/opsService';
import { ADMIN_STATUS, ORDER_STATUS, useDates } from '@/admin/config/statuses';
import { initials } from '@/shared/utils/initials';
import { useT } from '@/shared/i18n/createI18n';

// Log targets like "SB-1004 → confirmed" or "Rahim → Super admin": translate the part after →
function logTarget(target = '', t) {
  const [left, right] = target.split(' → ');
  if (right === undefined) return target;
  return `${left} → ${t(ORDER_STATUS[right]?.[1] ?? right)}`;
}

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin — content, orders, requests, customers' },
  { value: 'super_admin', label: 'Super admin — everything, incl. admins' },
];

export default function AdminsView() {
  const toast = useToast();
  const { admin: me } = useAdminAuth();
  const { admins, ready } = useAdmins();
  const { logs } = useAuditLogs(40);
  const [inviting, setInviting] = useState(false);
  const [link, setLink] = useState(null); // demo: invite link to share
  const [confirm, setConfirm] = useState(null); // { admin, action }
  const t = useT();
  const { ago, date } = useDates();

  const run = async (fn, title) => {
    try {
      await fn();
      toast({ title });
    } catch (err) {
      toast({ title: 'Not changed', description: t(err.message), tone: 'error' });
    }
  };

  const columns = [
    {
      key: 'name', header: t('Admin'), primary: true,
      render: (a) => (
        <span className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{initials(a.name)}</span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-slate-900">{a.name} {a.id === me?.id && <span className="text-xs font-normal text-slate-500">{t('(you)')}</span>}</span>
            <span className="block truncate text-xs text-slate-500">{a.email}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'role', header: t('Role'),
      render: (a) =>
        a.id === me?.id ? (
          t(ROLE_LABELS[a.role])
        ) : (
          <label onClick={(e) => e.stopPropagation()}>
            <span className="sr-only">{t('Role for {name}', { name: a.name })}</span>
            <select
              value={a.role}
              onChange={(e) => run(() => updateAdmin(a.id, { role: e.target.value }, me.id), t('{name} is now {role}', { name: a.name, role: t(ROLE_LABELS[e.target.value]) }))}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-amber-500 focus:outline-none"
            >
              <option value="admin">{t('Admin')}</option>
              <option value="super_admin">{t('Super admin')}</option>
            </select>
          </label>
        ),
    },
    { key: 'status', header: t('Status'), render: (a) => <Badge tone={ADMIN_STATUS[a.status][0]}>{t(ADMIN_STATUS[a.status][1])}</Badge> },
    { key: 'last', header: t('Last sign-in'), render: (a) => (a.lastLoginAt ? ago(a.lastLoginAt) : a.status === 'invited' ? t('Invite expires {date}', { date: date(a.inviteExpires) }) : t('Never')) },
    {
      key: 'actions', header: <span className="sr-only">{t('Actions')}</span>, align: 'right',
      render: (a) =>
        a.id === me?.id ? null : (
          <span className="inline-flex gap-1">
            {a.status === 'invited' && (
              <Button size="sm" variant="ghost" onClick={async () => {
                const token = await resendInvite(a.id);
                setLink({ name: a.name, token });
              }}>{t('Resend')}</Button>
            )}
            {a.status === 'active' && <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setConfirm({ admin: a, action: 'disabled' })}>{t('Deactivate')}</Button>}
            {a.status === 'disabled' && <Button size="sm" variant="ghost" onClick={() => run(() => updateAdmin(a.id, { status: 'active' }, me.id), t('{name} reactivated', { name: a.name }))}>{t('Reactivate')}</Button>}
            {a.status === 'invited' && <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setConfirm({ admin: a, action: 'cancel' })}>{t('Cancel invite')}</Button>}
          </span>
        ),
    },
  ];

  return (
    <>
      <PageHeader title={t('Admins')} description={t('Staff who can sign in to this panel.')} actions={<Button icon="plus" onClick={() => setInviting(true)}>{t('Invite admin')}</Button>} />

      <Card bodyClassName="p-0">
        <DataTable columns={columns} rows={admins} loading={!ready} caption={t('Admins')} />
      </Card>

      <Card title={t('Activity log')} description={t('Recent changes made in the admin panel.')} className="mt-6" bodyClassName="p-0">
        {logs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">{t('No activity yet.')}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span><span className="font-medium text-slate-900">{l.actor}</span> <span className="text-slate-600">{t(l.action).toLowerCase()}</span> <span className="text-slate-900">{logTarget(l.target, t)}</span></span>
                <span className="text-xs text-slate-500" title={date(l.at, true)}>{ago(l.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {inviting && <InviteModal onClose={() => setInviting(false)} onInvited={(a) => { setInviting(false); setLink({ name: a.name, token: a.inviteToken }); }} />}
      {link && <InviteLinkModal {...link} onClose={() => setLink(null)} />}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.action === 'cancel' ? t('Cancel the invite for {name}?', { name: confirm?.admin.name }) : t('Deactivate {name}?', { name: confirm?.admin.name })}
        message={confirm?.action === 'cancel' ? t('The invite link stops working.') : t('They are signed out and can’t sign in until reactivated.')}
        confirmLabel={confirm?.action === 'cancel' ? t('Cancel invite') : t('Deactivate')}
        onConfirm={() => run(() => updateAdmin(confirm.admin.id, { status: 'disabled' }, me.id), confirm.action === 'cancel' ? t('Invite cancelled') : t('{name} deactivated', { name: confirm.admin.name }))}
      />
    </>
  );
}

function InviteModal({ onClose, onInvited }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', role: 'admin' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const t = useT();
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors({}); };

  async function submit(e) {
    e?.preventDefault();
    setBusy(true);
    try {
      const a = await inviteAdmin(form);
      toast({ title: 'Invite created', description: a.email });
      onInvited(a);
    } catch (err) {
      setErrors(err.field ? { [err.field]: t(err.message) } : { form: t(err.message) });
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t('Invite an admin')}
      description={t('They get a link to set their own password. Links expire after 7 days.')}
      footer={<><Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button><Button onClick={submit} loading={busy}>{t('Send invite')}</Button></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <Input id="inv-name" label={t('Name')} value={form.name} onChange={set('name')} error={errors.name} maxLength={80} />
        <Input id="inv-email" label={t('Work email')} type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Select id="inv-role" label={t('Role')} value={form.role} onChange={set('role')} options={ROLE_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))} />
      </form>
    </Modal>
  );
}

// DEMO: there is no email yet, so the link is shown to copy. Phase 4: it is emailed and never shown.
function InviteLinkModal({ name, token, onClose }) {
  const base = useAdminBase();
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}${base}/invite/${token}`;
  const [copied, setCopied] = useState(false);
  const t = useT();
  return (
    <Modal open onClose={onClose} title={t('Invite link for {name}', { name })} footer={<Button onClick={onClose}>{t('Done')}</Button>}>
      <Alert tone="warning" className="mb-3">{t('Demo mode: email isn’t connected, so share this link yourself. Anyone with it can create this admin account.')}</Alert>
      <div className="flex gap-2">
        <input readOnly value={url} aria-label={t('Invite link')} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700" />
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              /* clipboard blocked: the field is selectable */
            }
          }}
        >
          {copied ? t('Copied') : t('Copy')}
        </Button>
      </div>
    </Modal>
  );
}
