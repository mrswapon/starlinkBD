'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { ListEditor, useUnsavedChanges } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useAlerts, useAlertSettings, saveAlertSettings, ALERT_TYPES } from '@/shared/services/alertService';
import { useDates } from '@/admin/config/statuses';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

const EVENTS = [
  { key: 'order', hint: 'A customer places an order (plan or shop).' },
  { key: 'request', hint: 'Someone sends the “Talk to our team” form.' },
  { key: 'priceCheck', hint: 'A signed-in customer checks the setup price for their address.' },
];
const pick = (s) => ({ emails: [...s.emails], phones: [...s.phones], events: structuredClone(s.events) });

// Admin → Alerts (super admin): who gets an email / SMS for each event + recent alerts
export default function AlertsView() {
  const { settings, ready } = useAlertSettings();
  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  return <Editor key={settings.updatedAt ?? 'seed'} settings={settings} />;
}

function Editor({ settings }) {
  const t = useT();
  const toast = useToast();
  const initial = useMemo(() => pick(settings), [settings]);
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedChanges(dirty && !saving);

  const setList = (key) => (list) => {
    setForm((f) => ({ ...f, [key]: list }));
    setError(null);
  };
  const flip = (event, channel) => setForm((f) => ({ ...f, events: { ...f.events, [event]: { ...f.events[event], [channel]: !f.events[event]?.[channel] } } }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAlertSettings(form);
      toast({ title: t('Alert settings saved') });
    } catch (err) {
      setError({ field: err.field, message: t(err.message, err.vars) });
    } finally {
      setSaving(false);
    }
  }

  const noRecipients = !form.emails.length && !form.phones.length;

  return (
    <form onSubmit={save} noValidate>
      <PageHeader title={t('Alerts')} description={t('Get an email or SMS when something new comes in, so nobody has to keep the panel open.')} />

      <Alert tone="info" className="mb-6">
        {t('Alerts appear in the bell at the top right, and are emailed / texted to the people below.')}
      </Alert>
      {settings.emailEnabled === false && <Alert tone="warning" className="mb-6">{t('Email isn’t set up on the server (SMTP), so no alert emails are sent.')}</Alert>}
      {settings.smsEnabled === false && <Alert tone="warning" className="mb-6">{t('SMS isn’t connected yet (add an SMS provider in backend/.env). Until then alerts go by email only.')}</Alert>}
      {error && !error.field && <Alert tone="error" className="mb-6">{error.message}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('Who gets alerts')} description={t('Up to 10 of each.')}>
          <div className="space-y-6">
            <div>
              <ListEditor id="emails" label={t('Email addresses')} items={form.emails} onChange={setList('emails')} placeholder="team@example.com" max={10} />
              {error?.field === 'emails' && <p className="mt-1.5 text-sm text-red-600">{error.message}</p>}
            </div>
            <div>
              <ListEditor id="phones" label={t('Mobile numbers for SMS')} hint={t('Bangladeshi numbers, e.g. 01712 345678.')} items={form.phones} onChange={setList('phones')} placeholder="01XXX XXXXXX" max={10} />
              {error?.field === 'phones' && <p className="mt-1.5 text-sm text-red-600">{error.message}</p>}
            </div>
          </div>
        </Card>

        <Card title={t('What to send')} description={t('Choose email, SMS or both for each event.')}>
          {noRecipients && <Alert tone="warning" className="mb-4">{t('Add at least one email or mobile number — otherwise nothing is sent.')}</Alert>}
          <ul className="divide-y divide-slate-100">
            {EVENTS.map((ev) => (
              <li key={ev.key} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium text-slate-900"><Icon name={ALERT_TYPES[ev.key].icon} size={16} className="text-slate-500" /> {t(ALERT_TYPES[ev.key].label)}</p>
                  <p className="text-sm text-slate-500">{t(ev.hint)}</p>
                </div>
                <div className="flex gap-2">
                  {['email', 'sms'].map((ch) => {
                    const on = !!form.events[ev.key]?.[ch];
                    return (
                      <button
                        key={ch}
                        type="button"
                        aria-pressed={on}
                        onClick={() => flip(ev.key, ch)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors',
                          on ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        )}
                      >
                        <Icon name={on ? 'check' : ch === 'email' ? 'mail' : 'phone'} size={14} />
                        {ch === 'email' ? t('Email') : t('SMS')}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <RecentAlerts />

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {dirty && <span className="mr-auto text-sm text-slate-500 sm:mr-0">{t('Unsaved changes')}</span>}
        <Button variant="secondary" onClick={() => { setForm(initial); setError(null); }} disabled={!dirty}>{t('Discard')}</Button>
        <Button type="submit" loading={saving} disabled={!dirty} icon="check">{t('Save alert settings')}</Button>
      </div>
    </form>
  );
}

function RecentAlerts() {
  const t = useT();
  const href = useAdminHref();
  const { alerts, ready } = useAlerts(30);
  const { ago } = useDates();

  return (
    <Card title={t('Recent alerts')} description={t('The last 30, and whether each email / SMS was sent.')} className="mt-6" bodyClassName="p-0">
      {!ready ? (
        <Skeleton className="m-4 h-40" />
      ) : alerts.length === 0 ? (
        <EmptyState icon="inbox" title={t('No alerts yet')} description={t('New orders, requests and price checks appear here.')} />
      ) : (
        <ul className="divide-y divide-slate-100">
          {alerts.map((a) => (
            <li key={a.id}>
              <Link href={href(a.href)} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 sm:px-6">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon name={ALERT_TYPES[a.type]?.icon ?? 'info'} size={16} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-900">{t(ALERT_TYPES[a.type]?.label ?? 'Alert')}: {a.title}</span>
                  <span className="block truncate text-sm text-slate-500">{a.detail}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {a.channels?.length
                    ? a.channels.map((c) => <DeliveryBadge key={c} channel={c} deliveries={a.deliveries} t={t} />)
                    : <Badge tone="gray">{t('Bell only')}</Badge>}
                </span>
                <span className="w-20 shrink-0 text-right text-sm text-slate-400">{ago(a.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// "Email sent" / "SMS failed" / "Sending…" for one channel of an alert
function DeliveryBadge({ channel, deliveries = [], t }) {
  const list = deliveries.filter((d) => d.channel === channel);
  const name = channel === 'email' ? t('Email') : t('SMS');
  const failed = list.filter((d) => d.status === 'failed');
  if (!list.length || list.some((d) => d.status === 'queued')) return <Badge tone="blue">{name} · {t('Sending…')}</Badge>;
  if (failed.length) {
    return (
      <span title={failed.map((d) => d.error).filter(Boolean).join('\n')}>
        <Badge tone="red">{name} · {failed.length === list.length ? t('Failed') : t('{n} of {total} failed', { n: failed.length, total: list.length })}</Badge>
      </span>
    );
  }
  return <Badge tone="green">{name} · {t('Sent')}</Badge>;
}
