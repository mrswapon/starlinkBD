'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Select, Textarea, PasswordInput } from '@/admin/components/ui/Field';
import { Badge, Card, PageHeader, Alert, EmptyState, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import DataTable from '@/admin/components/ui/DataTable';
import Pagination from '@/admin/components/ui/Pagination';

// Reference page for the admin UI kit (not in the sidebar). Use these pieces in every module.
const SAMPLE = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: ['Standard Kit', 'Mini Kit', 'Mesh Router', 'Pipe Mount', 'Cable 45 m'][i % 5] + ` #${i + 1}`,
  category: ['Kits', 'Kits', 'Routers', 'Mounts', 'Accessories'][i % 5],
  price: [52000, 38000, 14500, 4800, 6500][i % 5],
  status: i % 4 === 0 ? 'draft' : 'published',
}));

export default function UiKitShowcase() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const rows = useMemo(() => SAMPLE.slice((page - 1) * 5, page * 5), [page]);

  const columns = [
    { key: 'name', header: 'Product', primary: true },
    { key: 'category', header: 'Category' },
    { key: 'price', header: 'Price', align: 'right', render: (r) => `৳ ${r.price.toLocaleString('en-IN')}` },
    { key: 'status', header: 'Status', render: (r) => <Badge tone={r.status === 'published' ? 'green' : 'gray'}>{r.status}</Badge> },
  ];

  return (
    <>
      <PageHeader title="UI kit" description="Building blocks for every admin screen." actions={<Button icon="plus">Primary action</Button>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Buttons">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger" icon="trash">Delete</Button>
            <Button loading>Saving</Button>
            <Button size="sm" variant="secondary" icon="edit">Small</Button>
          </div>
        </Card>

        <Card title="Badges & alerts">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge>Draft</Badge><Badge tone="green">Published</Badge><Badge tone="amber">Pending</Badge><Badge tone="red">Cancelled</Badge><Badge tone="blue">Shipped</Badge>
          </div>
          <div className="space-y-2">
            <Alert tone="success">Product saved.</Alert>
            <Alert tone="warning" title="Low stock">Only 2 Mini Kits left.</Alert>
          </div>
        </Card>

        <Card title="Form fields">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input id="k-name" label="Name" required placeholder="Standard Kit" />
            <Input id="k-price" label="Price (৳)" type="number" error="Enter a price." />
            <Select id="k-cat" label="Category" placeholder="Choose…" options={[{ value: 'kits', label: 'Kits' }, { value: 'routers', label: 'Routers' }]} />
            <PasswordInput id="k-pw" label="Password" hint="At least 10 characters." />
            <Textarea id="k-desc" label="Description" className="sm:col-span-2" rows={3} />
          </div>
        </Card>

        <Card title="Dialogs, toasts, loading">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setModal(true)}>Open modal</Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>Delete…</Button>
            <Button variant="secondary" onClick={() => toast({ title: 'Saved', description: 'Your changes are live.' })}>Success toast</Button>
            <Button variant="secondary" onClick={() => toast({ title: 'Could not save', description: 'Please try again.', tone: 'error' })}>Error toast</Button>
          </div>
          <div className="mt-5 space-y-2">
            <Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" />
          </div>
        </Card>
      </div>

      <Card title="Data table" description="Table on desktop, cards on mobile." className="mt-6" bodyClassName="p-0">
        <DataTable columns={columns} rows={rows} caption="Sample products" />
        <Pagination page={page} pageSize={5} total={SAMPLE.length} onPageChange={setPage} />
      </Card>

      <Card title="Empty state" className="mt-6" bodyClassName="p-0">
        <EmptyState icon="box" title="No products yet" description="Add your first product to show it in the shop." action={<Button icon="plus">Add product</Button>} />
      </Card>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Edit category"
        description="Changes show in the shop filters."
        footer={<><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button onClick={() => setModal(false)}>Save</Button></>}
      >
        <Input id="m-name" label="Name" defaultValue="Kits" />
      </Modal>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={async () => { await new Promise((r) => setTimeout(r, 600)); toast({ title: 'Deleted' }); }}
        title="Delete this product?"
        message="It will be removed from the shop. This can’t be undone."
        confirmLabel="Delete"
      />
    </>
  );
}
