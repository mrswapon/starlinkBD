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

const PAGE_SIZE = 10;
const KIND = 'support';

// Messages from the website's “Talk to our team” form.
// (Older entries marked “Setup” came from the previous Start flow — Start now creates orders.)
export default function RequestsView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { support: list, ready } = useRequests();
  const { admins } = useAdmins();
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const openId = params.get('open');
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
  const openCount = list.filter((r) => r.status !== 'resolved').length;

  const setOpen = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('open', id);
    else p.delete('open');
    router.replace(`${pathname}${p.size ? `?${p}` : ''}`, { scroll: false });
  };

  const badge = (s) => <Badge tone={REQUEST_STATUS[KIND][s][0]}>{REQUEST_STATUS[KIND][s][1]}</Badge>;

  const columns = [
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
    { key: 'status', header: 'Status', render: (r) => badge(r.status) },
  ];

  const statusOptions = [
    { value: 'open', label: 'Open' },
    ...REQUEST_STATUSES[KIND].map((s) => ({ value: s, label: REQUEST_STATUS[KIND][s][1] })),
    { value: 'all', label: 'All' },
  ];

  return (
    <>
      <PageHeader
        title="Requests"
        description={`Messages from the website’s “Talk to our team” form.${ready && openCount ? ` ${openCount} open.` : ''}`}
      />

      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name, phone, place or message" label="Search requests" />
          <Select id="req-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={statusOptions} aria-label="Status" />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption="Support requests"
          onRowClick={(r) => setOpen(r.id)}
          empty={<EmptyState icon="inbox" title={status === 'open' ? 'Nothing open' : 'No requests match'} description={status === 'open' ? 'You’re all caught up.' : 'Try another filter.'} />}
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
    <Modal open onClose={onClose} size="lg" title={`Request from ${r.name}`} description={`Received ${formatDate(r.createdAt, true)}`}>
      <div className="grid gap-6 pb-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-4">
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
