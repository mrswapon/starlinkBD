'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/admin/components/ui/Button';
import { Input, Select, Textarea, Field, inputClass } from '@/admin/components/ui/Field';
import { Alert, Card, EmptyState, PageHeader, Badge } from '@/admin/components/ui/Display';
import { Toggle, ListEditor, useUnsavedChanges } from '@/admin/components/ui/Controls';
import { MultiImageUploader } from '@/admin/components/ui/ImageUploader';
import { ConfirmDialog } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import Icon from '@/admin/components/ui/Icon';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useCategories, useProductById, saveProduct, deleteProduct } from '@/shared/services/contentService';
import { slugify, formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';

// stockQty starts empty: it must be filled in (a default of 0 made every new product “Out of stock”)
const BLANK = { name: '', slug: '', categoryId: '', description: '', highlights: [], price: '', stockQty: '', featured: false, status: 'published', images: [] };


// "45,500" -> "45500"; anything else (e.g. decimals) stays invalid and is reported on Save
const plainNumber = (v) => v.replace(/[,\s]/g, '');

const toForm = (p) => ({ ...BLANK, ...p, price: String(p.price), stockQty: String(p.stockQty), highlights: p.highlights ?? [], images: p.images ?? [] });

// Create (id undefined) or edit a product
export default function ProductForm({ id }) {
  const { product, ready } = useProductById(id);

  if (id && !ready) return <div className="h-96 animate-pulse rounded-xl bg-white" aria-label="Loading product" />;
  if (id && !product) return <NotFound />;
  // key: re-mount the form when switching products
  return <Editor key={id ?? 'new'} initial={product ? toForm(product) : BLANK} id={id} />;
}

function NotFound() {
  const href = useAdminHref();
  return (
    <Card bodyClassName="p-0">
      <EmptyState icon="box" title="Product not found" description="It may have been deleted." action={<Button href={href('/products')} variant="secondary">Back to products</Button>} />
    </Card>
  );
}

function Editor({ initial, id }) {
  const router = useRouter();
  const href = useAdminHref();
  const toast = useToast();
  const { categories } = useCategories();
  const [form, setForm] = useState(initial);
  const [slugEdited, setSlugEdited] = useState(!!id);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'delete' | 'discard'

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  useUnsavedChanges(dirty && !saving);

  const set = (key) => (v) => {
    const value = v?.target ? v.target.value : v;
    setForm((f) => ({ ...f, [key]: value, ...(key === 'name' && !slugEdited ? { slug: slugify(value) } : {}) }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined, ...(key === 'name' && !slugEdited ? { slug: undefined } : {}) }));
  };

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Enter a product name.';
    if (form.slug.trim() && !slugify(form.slug)) e.slug = 'Use English letters, numbers and dashes — or leave empty to create one automatically.';
    if (!form.categoryId) e.categoryId = 'Choose a category.';
    if (!/^\d+$/.test(plainNumber(form.price))) e.price = form.price.includes('.') ? 'Prices are in whole taka — remove the decimals (e.g. 45500).' : 'Enter a price in taka, e.g. 45500.';
    if (!/^\d+$/.test(plainNumber(form.stockQty))) e.stockQty = 'Enter how many are in stock as a whole number (0 if none).';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(Object.keys(errs)[0])?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await saveProduct({ ...form, id, slug: slugify(form.slug), price: plainNumber(form.price), stockQty: plainNumber(form.stockQty) });
      toast({ title: id ? 'Product updated' : 'Product created', description: saved.status === 'published' ? 'It’s live in the shop.' : 'Saved as draft (hidden from the shop).' });
      router.push(href('/products'));
    } catch (err) {
      setErrors(err.field ? { [err.field]: err.message } : { form: err.message });
      if (err.field) document.getElementById(err.field)?.focus();
      setSaving(false);
    }
  }

  const leave = () => (dirty ? setConfirm('discard') : router.push(href('/products')));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-2">
        <Link href={href('/products')} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800" onClick={(e) => { if (dirty) { e.preventDefault(); setConfirm('discard'); } }}>
          <Icon name="chevronLeft" size={16} /> Products
        </Link>
      </div>
      <PageHeader
        title={id ? initial.name || 'Edit product' : 'New product'}
        description={id ? `Last saved ${initial.updatedAt ? new Date(initial.updatedAt).toLocaleString('en-GB') : ''}` : 'Fill in the details, then save.'}
        actions={
          id && initial.status === 'published' && (
            <Button variant="secondary" icon="external" href={`/shop/${initial.slug}`} target="_blank" rel="noopener">View in shop</Button>
          )
        }
      />

      {errors.form && <Alert tone="error" className="mb-6">{errors.form}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card title="Details">
            <div className="space-y-5">
              <Input id="name" label="Name" required value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Standard Kit" maxLength={80} />
              <Field id="slug" label="URL" hint={form.slug ? 'The web address of the product page. Letters, numbers and dashes.' : 'Filled in from the name. For names in Bangla, an address is created automatically when you save.'} error={errors.slug}>
                <div className="flex rounded-lg shadow-sm">
                  <span className="inline-flex items-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm text-slate-500">/shop/</span>
                  <input
                    id="slug"
                    value={form.slug}
                    onChange={(e) => { setSlugEdited(true); set('slug')(e); }}
                    onBlur={() => setForm((f) => ({ ...f, slug: slugify(f.slug) }))}
                    aria-invalid={!!errors.slug}
                    className={cn(inputClass(errors.slug), 'rounded-l-none shadow-none')}
                  />
                </div>
              </Field>
              <Textarea id="description" label="Short description" value={form.description} onChange={set('description')} rows={3} maxLength={300} hint={`${form.description.length}/300 · Shown on the product card and page.`} />
              <ListEditor id="highlights" label="Key features" items={form.highlights} onChange={set('highlights')} placeholder="e.g. 1-year local warranty" hint="Shown as a ✓ list on the product page. Press Enter to add." />
            </div>
          </Card>

          <Card title="Images">
            <MultiImageUploader images={form.images} onChange={set('images')} onError={(m) => toast({ title: 'Image not added', description: m, tone: 'error' })} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Visibility">
            <div className="space-y-5">
              <Toggle label="Published" description={form.status === 'published' ? 'Visible in the shop.' : 'Draft — hidden from the shop.'} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
              <Toggle label="Featured" description="Shown first when sorting by Featured." checked={form.featured} onChange={set('featured')} />
            </div>
          </Card>

          <Card title="Price & stock">
            <div className="space-y-5">
              <Field id="price" label="Price (৳)" required error={errors.price} hint={/^\d+$/.test(plainNumber(form.price)) ? `Shown as ${formatPrice(Number(plainNumber(form.price)))}` : 'Whole taka, e.g. 45500 or 45,500'}>
                <input id="price" inputMode="numeric" value={form.price} onChange={(e) => set('price')(e.target.value.replace(/[^\d,.\s]/g, ''))} aria-invalid={!!errors.price} className={inputClass(errors.price)} placeholder="52000" />
              </Field>
              <Field id="stockQty" label="Stock quantity" error={errors.stockQty} required hint={plainNumber(form.stockQty) === '0' ? 'Shows as “Out of stock” and can’t be ordered.' : 'Units available to sell. Use 0 if none.'}>
                <input id="stockQty" inputMode="numeric" value={form.stockQty} onChange={(e) => set('stockQty')(e.target.value.replace(/[^\d,.\s]/g, ''))} aria-invalid={!!errors.stockQty} className={inputClass(errors.stockQty)} />
              </Field>
              {plainNumber(form.stockQty) === '0' && <Badge tone="red">Out of stock</Badge>}
            </div>
          </Card>

          <Card title="Organization">
            <Select id="categoryId" label="Category" required placeholder="Choose a category" value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            <p className="mt-2 text-sm text-slate-500">
              Manage in <Link href={href('/categories')} className="font-medium text-amber-700 hover:underline">Categories</Link>.
            </p>
          </Card>
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div>
          {id && (
            <Button variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setConfirm('delete')}>Delete</Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="hidden text-sm text-slate-500 sm:inline">Unsaved changes</span>}
          <Button variant="secondary" onClick={leave}>Cancel</Button>
          <Button type="submit" loading={saving} icon="check">{id ? 'Save changes' : 'Create product'}</Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title={`Delete “${initial.name}”?`}
        message="It will be removed from the shop. This can’t be undone. To hide it instead, turn off Published."
        confirmLabel="Delete product"
        onConfirm={async () => {
          await deleteProduct(id);
          toast({ title: 'Product deleted', description: initial.name });
          router.push(href('/products'));
        }}
      />
      <ConfirmDialog
        open={confirm === 'discard'}
        onClose={() => setConfirm(null)}
        title="Discard unsaved changes?"
        message="Your changes to this product will be lost."
        confirmLabel="Discard changes"
        onConfirm={async () => router.push(href('/products'))}
      />
    </form>
  );
}
