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
import { REQUEST_STATUS, timeAgo } from '@/admin/config/statuses';
import { formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

const PAGE_SIZE = 10;
const KINDS = {
  support: { label: 'Support requests', hint: 'From the “Talk to our team” form and the home page Start flow (marked Setup).' },
  coverage: { label: 'Coverage checks', hint: 'Addresses entered in the home page “Get started” box.' },
};

export default function RequestsView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { support, coverage, ready } = useRequests();
  const { admins } = useAdmins();
  const [kind, setKind] = useState(params.get('tab') === 'coverage' ? 'coverage' : 'support');
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const openId = params.get('open');

  const list = kind === 'support' ? support : coverage;
  const adminName = (id) => admins.find((a) => a.id === id)?.name;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const closed = kind === 'support' ? ['resolved'] : ['closed'];
    return list.filter(
      (r) =>
        (status === 'all' || (status === 'open' ? !closed.includes(r.status) : r.status === status)) &&
        (!term || [r.name, r.phone, r.location, r.message, r.address, r.email].some((v) => v?.toLowerCase().includes(term)))
    );
  }, [list, kind, status, q]);

  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selected = openId ? list.find((r) => r.id === openId) ?? [...support, ...coverage].find((r) => r.id === openId) : null;
  const selectedKind = selected && support.includes(selected) ? 'support' : 'coverage';

  const setOpen = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('open', id);
    else p.delete('open');
    router.replace(`${pathname}${p.size ? `?${p}` : ''}`, { scroll: false });
  };

  const badge = (k, s) => <Badge tone={REQUEST_STATUS[k][s][0]}>{REQUEST_STATUS[k][s][1]}</Badge>;

  const columns = kind === 'support'
    ? [
        {
          key: 'name', header: 'From', primary: true,
          render: (r) => (
            <span>
              <span className="flex items-center gap-2 font-medium text-slate-900">{r.name} {r.kind === 'setup' && <Badge tone="blue">Setup</Badge>}</span>
              <span className="block text-xs text-slate-500">{r.phone}</span>
            </span>
          ),
        },
        { key: 'location', header: 'Location' },
        { key: 'plan', header: 'Interested in', render: (r) => r.plan || '—' },
        { key: 'message', header: 'Message', hideOnMobile: true, render: (r) => <span className="line-clamp-1 max-w-xs text-slate-600">{r.message || '—'}</span> },
        { key: 'assigned', header: 'Assigned', render: (r) => adminName(r.assignedTo) ?? <span className="text-slate-400">—</span> },
        { key: 'date', header: 'Received', render: (r) => timeAgo(r.createdAt) },
        { key: 'status', header: 'Status', render: (r) => badge('support', r.status) },
      ]
    : [
        { key: 'address', header: 'Address', primary: true },
        { key: 'email', header: 'Signed-in customer', render: (r) => r.email || <span className="text-slate-400">Guest</span> },
        { key: 'date', header: 'Received', render: (r) => timeAgo(r.createdAt) },
        { key: 'status', header: 'Status', render: (r) => badge('coverage', r.status) },
      ];

  const statusOptions = [
    { value: 'open', label: 'Open' },
    ...REQUEST_STATUSES[kind].map((s) => ({ value: s, label: REQUEST_STATUS[kind][s][1] })),
    { value: 'all', label: 'All' },
  ];

  return (
    <>
      <PageHeader title="Requests" description="Messages and coverage checks from the website." />

      <Card bodyClassName="p-0">
        <div role="tablist" aria-label="Request type" className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2">
          {Object.entries(KINDS).map(([k, v]) => {
            const open = (k === 'support' ? support.filter((r) => r.status !== 'resolved') : coverage.filter((r) => r.status === 'new')).length;
            return (
              <button
                key={k}
                role="tab"
                aria-selected={kind === k}
                onClick={() => { setKind(k); setStatus('open'); setPage(1); }}
                className={cn('-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap', kind === k ? 'border-amber-500 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {v.label} {open > 0 && <span className="ml-1 rounded-full bg-amber-100 px-1.5 text-xs text-amber-800">{open}</span>}
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name, phone, place or message" label="Search requests" />
          <Select id="req-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={statusOptions} aria-label="Status" />
        </div>
        <p className="px-5 pt-3 text-sm text-slate-500">{KINDS[kind].hint}</p>
        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption={KINDS[kind].label}
          onRowClick={(r) => setOpen(r.id)}
          empty={<EmptyState icon="inbox" title={status === 'open' ? 'Nothing open' : 'No requests match'} description={status === 'open' ? 'You’re all caught up.' : 'Try another filter.'} />}
        />
        <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Card>

      {selected && <RequestModal key={selected.id} kind={selectedKind} request={selected} admins={admins} onClose={() => setOpen(null)} />}
    </>
  );
}

function RequestModal({ kind, request: r, admins, onClose }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function patch(p, msg) {
    setBusy(true);
    try {
      await updateRequest(kind, r.id, p);
      toast({ title: msg });
    } catch (err) {
      toast({ title: 'Could not update', description: err.message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={kind === 'support' ? `Request from ${r.name}` : 'Coverage check'} description={`Received ${formatDate(r.createdAt, true)}`}>
      <div className="grid gap-6 pb-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-4">
          {kind === 'support' ? (
            <>
              {r.kind === 'setup' && (
                <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><Badge tone="blue">Setup request</Badge> from the website’s Start flow · ref <span className="font-mono font-semibold text-slate-900">{r.ref}</span></p>
              )}
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">Phone</dt>
                <dd><a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-amber-700 hover:underline">{r.phone}</a></dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">Service</dt><dd className="text-slate-800">{r.service === 'anywhere' ? 'Wherever you are (mobile)' : 'Home'}</dd></>}
                <dt className="text-slate-500">{r.kind === 'setup' ? 'District' : 'Location'}</dt><dd className="text-slate-800">{r.location}</dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">Address</dt><dd className="text-slate-800">{r.address}</dd></>}
                <dt className="text-slate-500">{r.kind === 'setup' ? 'Plan' : 'Interested in'}</dt><dd className="text-slate-800">{r.plan || '—'}</dd>
                {r.kind === 'setup' && <><dt className="text-slate-500">Installation</dt><dd className="text-slate-800">{r.installation ? 'Yes' : 'No'}</dd></>}
              </dl>
              <div>
                <p className="mb-1 text-sm font-medium text-slate-700">Message</p>
                <p className="rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-800">{r.message || 'No message.'}</p>
              </div>
            </>
          ) : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-slate-500">Address</dt><dd className="font-medium text-slate-900">{r.address}</dd>
              <dt className="text-slate-500">Customer</dt><dd className="text-slate-800">{r.email || 'Guest (not signed in)'}</dd>
            </dl>
          )}
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Internal notes</p>
            <Notes notes={r.notes} onAdd={(t) => addRequestNote(kind, r.id, t)} />
          </div>
        </div>
        <div className="space-y-4">
          <Select
            id="req-modal-status"
            label="Status"
            value={r.status}
            disabled={busy}
            onChange={(e) => patch({ status: e.target.value }, `Marked as ${REQUEST_STATUS[kind][e.target.value][1].toLowerCase()}`)}
            options={REQUEST_STATUSES[kind].map((s) => ({ value: s, label: REQUEST_STATUS[kind][s][1] }))}
          />
          <Select
            id="req-modal-assign"
            label="Assigned to"
            value={r.assignedTo ?? ''}
            disabled={busy}
            placeholder="Unassigned"
            onChange={(e) => patch({ assignedTo: e.target.value }, e.target.value ? `Assigned to ${admins.find((a) => a.id === e.target.value)?.name}` : 'Unassigned')}
            options={admins.filter((a) => a.status === 'active').map((a) => ({ value: a.id, label: a.name }))}
          />
        </div>
      </div>
    </Modal>
  );
}
