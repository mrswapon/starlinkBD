'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input } from '@/admin/components/ui/Field';
import { Card, EmptyState, PageHeader, Skeleton, Badge } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { MoveButtons } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { useCategories, useProducts, saveCategory, deleteCategory, moveCategory } from '@/shared/services/contentService';

// Shop categories: add, rename, reorder, delete (only when unused)
export default function CategoriesManager() {
  const toast = useToast();
  const { categories, ready } = useCategories();
  const { products } = useProducts({ all: true });
  const [editing, setEditing] = useState(null); // {} = new, category = rename
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, products.filter((p) => p.categoryId === c.id).length])), [categories, products]);

  const open = (cat) => {
    setEditing(cat);
    setName(cat.name ?? '');
    setError('');
  };

  async function save(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      await saveCategory({ id: editing.id, name });
      toast({ title: editing.id ? 'Category renamed' : 'Category added', description: name.trim() });
      setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Categories" description="Groups used for the shop filters. The order here is the order on the website." actions={<Button icon="plus" onClick={() => open({})}>Add category</Button>} />

      <Card bodyClassName="p-0">
        {!ready ? (
          <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : categories.length === 0 ? (
          <EmptyState icon="tag" title="No categories yet" description="Add a category, then assign products to it." action={<Button icon="plus" onClick={() => open({})}>Add category</Button>} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {categories.map((c, i) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <MoveButtons
                  label={c.name}
                  first={i === 0}
                  last={i === categories.length - 1}
                  onUp={() => moveCategory(c.id, -1)}
                  onDown={() => moveCategory(c.id, 1)}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">{c.name}</p>
                  <p className="text-sm text-slate-500">{counts[c.id] ? `${counts[c.id]} product${counts[c.id] > 1 ? 's' : ''}` : 'No products'}</p>
                </div>
                {counts[c.id] === 0 && <Badge tone="gray">Hidden in shop (empty)</Badge>}
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon="edit" onClick={() => open(c)} aria-label={`Rename ${c.name}`}>Rename</Button>
                  <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`}>
                    <span className="sr-only sm:not-sr-only">Delete</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Rename category' : 'Add category'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing?.id ? 'Save' : 'Add category'}</Button>
          </>
        }
      >
        <form onSubmit={save}>
          <Input id="cat-name" label="Name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} error={error} maxLength={40} placeholder="e.g. Routers" />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={`Delete “${toDelete?.name}”?`}
        message={counts[toDelete?.id] ? `It’s used by ${counts[toDelete?.id]} product(s). Move them to another category first.` : 'This can’t be undone.'}
        confirmLabel="Delete category"
        onConfirm={async () => {
          try {
            await deleteCategory(toDelete.id);
            toast({ title: 'Category deleted', description: toDelete.name });
          } catch (err) {
            toast({ title: 'Can’t delete', description: err.message, tone: 'error' });
          }
        }}
      />
    </>
  );
}
