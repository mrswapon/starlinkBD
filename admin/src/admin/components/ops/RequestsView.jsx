'use client';

import { useMemo, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import DataTable from '@/admin/components/ui/DataTable';
import Pagination from '@/admin/components/ui/Pagination';
import { Badge, Card, EmptyState, PageHeader } from '@/admin/components/ui/Display';
import { SearchInput } from '@/admin/components/ui/Controls';
import { Select } from '@/admin/components/ui/Field';
import { Modal } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import Notes from './Notes';
import { useRequests, useAdmins, updateRequest, addRequestNote, REQUEST_STATUSES } from '@/shared/services/opsService';
import { REQUEST_STATUS, useDates, useCatalogNames } from '@/admin/config/statuses';
import { useT } from '@/shared/i18n/createI18n';

const PAGE_SIZE = 10;
const KIND = 'support';

// Open/close the detail window with ?open=<id>
function useOpenParam() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const setOpen = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('open', id);
    else p.delete('open');
    router.replace(`${pathname}${p.size ? `?${p}` : ''}`, { scroll: false });
  };
  return [params.get('open'), setOpen];
}

// Requests page: messages from the website's "Talk to our team" form
export default function RequestsView() {
  const t = useT();
  const { support, ready } = useRequests();

  return (
    <>
      <PageHeader title={t('Requests')} description={t('Messages from the website’s “Talk to our team” form.')} />
      <SupportRequests list={support} ready={ready} />
    </>
  );
}

// Messages from the website's “Talk to our team” form.
// (Older entries marked “Setup” came from the previous Start flow — Start now creates orders.)
function SupportRequests({ list, ready }) {
  const { admins } = useAdmins();
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const t = useT();
  const { ago } = useDates();
  const names = useCatalogNames();
  const [openId, setOpen] = useOpenParam();
  const adminName = (id) => admins.find((a) => a.id === id)?.name;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter(
      (r) =>
        (status === 'all' || (status === 'open' ? r.status !== 'resolved' : r.status === status)) &&
        (!term || [r.name, r.phone, r.location, r.message, r.address].some((v) => v?.toLowerCase().includes(term)))
    );
  }, [list, status, q]);

  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selected = openId ? list.find((r) => r.id === openId) : null;

  const badge = (s) => <Badge tone={REQUEST_STATUS[KIND][s][0]}>{t(REQUEST_STATUS[KIND][s][1])}</Badge>;

  const columns = [
    {
      key: 'name', header: t('From'), primary: true,
      render: (r) => (
        <span>
          <span className="flex items-center gap-2 font-medium text-slate-900">{r.name} {r.kind === 'setup' && <Badge tone="blue">{t('Setup')}</Badge>}</span>
          <span className="block text-xs text-slate-500">{r.phone}</span>
        </span>
      ),
    },
    { key: 'location', header: t('Location') },
    { key: 'plan', header: t('Interested in'), render: (r) => names.plan(r.plan) || '—' },
    { key: 'message', header: t('Message'), hideOnMobile: true, render: (r) => <span className="line-clamp-1 max-w-xs text-slate-600">{r.message || '—'}</span> },
    { key: 'assigned', header: t('Assigned'), render: (r) => adminName(r.assignedTo) ?? <span className="text-slate-400">—</span> },
    { key: 'date', header: t('Received'), render: (r) => ago(r.createdAt) },
    { key: 'status', header: t('Status'), render: (r) => badge(r.status) },
  ];

  const statusOptions = [
    { value: 'open', label: t('Open') },
    ...REQUEST_STATUSES[KIND].map((s) => ({ value: s, label: t(REQUEST_STATUS[KIND][s][1]) })),
    { value: 'all', label: t('All') },
  ];

  return (
    <>
      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('Search name, phone, place or message')} label={t('Search requests')} />
          <Select id="req-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={statusOptions} aria-label={t('Status')} />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption={t('Support requests')}
          onRowClick={(r) => setOpen(r.id)}
          empty={<EmptyState icon="inbox" title={status === 'open' ? t('Nothing open') : t('No requests match')} description={status === 'open' ? t('You’re all caught up.') : t('Try another filter.')} />}
        />
        <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Card>

      {selected && <RequestModal key={selected.id} kind={KIND} request={selected} admins={admins} onClose={() => setOpen(null)} />}
    </>
  );
}

function RequestModal({ kind, request: r, admins, onClose }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const t = useT();
  const { date } = useDates();
  const names = useCatalogNames();

  async function patch(p, msg) {
    setBusy(true);
    try {
      await updateRequest(kind, r.id, p);
      toast({ title: msg });
    } catch (err) {
      toast({ title: 'Could not update', description: t(err.message), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={t('Request from {name}', { name: r.name })} description={t('Received {date}', { date: date(r.createdAt, true) })}>
      <div className="grid gap-6 pb-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-4">
            <>
              {r.kind === 'setup' && (
                <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><Badge tone="blue">{t('Setup request')}</Badge> {t('from the website’s Start flow · ref')} <span className="font-mono font-semibold text-slate-900">{r.ref}</span></p>
              )}
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">{t('Phone')}</dt>
                <dd><a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-amber-700 hover:underline">{r.phone}</a></dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">{t('Service')}</dt><dd className="text-slate-800">{r.service === 'anywhere' ? t('Wherever you are (mobile)') : t('Home')}</dd></>}
                <dt className="text-slate-500">{r.kind === 'setup' ? t('District') : t('Location')}</dt><dd className="text-slate-800">{r.location}</dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">{t('Address')}</dt><dd className="text-slate-800">{r.address}</dd></>}
                <dt className="text-slate-500">{r.kind === 'setup' ? t('Plan') : t('Interested in')}</dt><dd className="text-slate-800">{names.plan(r.plan) || '—'}</dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">{t('Installation')}</dt><dd className="text-slate-800">{r.installation ? t('Yes') : t('No')}</dd></>}
              </dl>
              <div>
                <p className="mb-1 text-sm font-medium text-slate-700">{t('Message')}</p>
                <p className="rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-800">{r.message || t('No message.')}</p>
              </div>
            </>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">{t('Internal notes')}</p>
            <Notes notes={r.notes} onAdd={(text) => addRequestNote(kind, r.id, text)} />
          </div>
        </div>
        <div className="space-y-4">
          <Select
            id="req-modal-status"
            label={t('Status')}
            value={r.status}
            disabled={busy}
            onChange={(e) => patch({ status: e.target.value }, t('Marked as {status}', { status: t(REQUEST_STATUS[kind][e.target.value][1]).toLowerCase() }))}
            options={REQUEST_STATUSES[kind].map((s) => ({ value: s, label: t(REQUEST_STATUS[kind][s][1]) }))}
          />
          <Select
            id="req-modal-assign"
            label={t('Assigned to')}
            value={r.assignedTo ?? ''}
            disabled={busy}
            placeholder={t('Unassigned')}
            onChange={(e) => patch({ assignedTo: e.target.value }, e.target.value ? t('Assigned to {name}', { name: admins.find((a) => a.id === e.target.value)?.name }) : t('Unassigned'))}
            options={admins.filter((a) => a.status === 'active').map((a) => ({ value: a.id, label: a.name }))}
          />
        </div>
      </div>
    </Modal>
  );
}
