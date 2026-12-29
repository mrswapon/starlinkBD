'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input } from '@/admin/components/ui/Field';
import { Card, EmptyState, PageHeader, Skeleton, Badge } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { MoveButtons } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { useCategories, useProducts, saveCategory, deleteCategory, moveCategory } from '@/shared/services/contentService';
import { useT } from '@/shared/i18n/createI18n';

// Shop categories: add, rename, reorder, delete (only when unused)
export default function CategoriesManager() {
  const toast = useToast();
  const t = useT();
  const { categories, ready } = useCategories({ admin: true });
  const { products } = useProducts({ all: true });
  const [editing, setEditing] = useState(null); // {} = new, category = rename
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, products.filter((p) => p.categoryId === c.id).length])), [categories, products]);

  const open = (cat) => {
    setEditing(cat);
    setName(cat.name ?? '');
    setNameBn(cat.nameBn ?? '');
    setError('');
  };

  async function save(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      await saveCategory({ id: editing.id, name, nameBn });
      toast({ title: editing.id ? t('Category saved') : t('Category added'), description: name.trim() });
      setEditing(null);
    } catch (err) {
      setError(t(err.message));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title={t('Categories')} description={t('Groups used for the shop filters. The order here is the order on the website.')} actions={<Button icon="plus" onClick={() => open({})}>{t('Add category')}</Button>} />

      <Card bodyClassName="p-0">
        {!ready ? (
          <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : categories.length === 0 ? (
          <EmptyState icon="tag" title={t('No categories yet')} description={t('Add a category, then assign products to it.')} action={<Button icon="plus" onClick={() => open({})}>{t('Add category')}</Button>} />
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
                  <p className="font-medium text-slate-900">
                    {c.name}
                    {c.nameBn && <span lang="bn" className="ml-2 font-bn font-normal text-slate-500">{c.nameBn}</span>}
                  </p>
                  <p className="text-sm text-slate-500">{counts[c.id] ? (counts[c.id] > 1 ? t('{count} products', { count: counts[c.id] }) : t('1 product')) : t('No products')}</p>
                </div>
                {counts[c.id] === 0 && <Badge tone="gray">{t('Hidden in shop (empty)')}</Badge>}
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon="edit" onClick={() => open(c)} aria-label={t('Edit {name}', { name: c.name })}>{t('Edit')}</Button>
                  <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(c)} aria-label={t('Delete {name}', { name: c.name })}>
                    <span className="sr-only sm:not-sr-only">{t('Delete')}</span>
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
        title={editing?.id ? t('Edit category') : t('Add category')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>{t('Cancel')}</Button>
            <Button onClick={save} loading={saving}>{editing?.id ? t('Save') : t('Add category')}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          <Input id="cat-name" label={t('Name')} value={name} onChange={(e) => { setName(e.target.value); setError(''); }} error={error} maxLength={40} placeholder={t('e.g. Routers')} />
          <Input id="cat-name-bn" lang="bn" label={t('Name in Bangla')} value={nameBn} onChange={(e) => setNameBn(e.target.value)} maxLength={40} placeholder={name || 'রাউটার'} hint={t('Optional. Empty = English is shown.')} />
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t('Delete “{name}”?', { name: toDelete?.name })}
        message={counts[toDelete?.id] ? t('It’s used by {count} product(s). Move them to another category first.', { count: counts[toDelete?.id] }) : t('This can’t be undone.')}
        confirmLabel={t('Delete category')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          try {
            await deleteCategory(toDelete.id);
            toast({ title: t('Category deleted'), description: toDelete.name });
          } catch (err) {
            toast({ title: t('Can’t delete'), description: counts[toDelete.id] ? t('It’s used by {count} product(s). Move them to another category first.', { count: counts[toDelete.id] }) : t(err.message), tone: 'error' });
          }
        }}
      />
    </>
  );
}
