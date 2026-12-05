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
import { useT, useLang } from '@/shared/i18n/createI18n';
import LangTabs from '@/admin/components/content/LangTabs';

// stockQty starts empty: it must be filled in (a default of 0 made every new product “Out of stock”)
const BLANK = { name: '', slug: '', categoryId: '', description: '', highlights: [], nameBn: '', descriptionBn: '', highlightsBn: [], price: '', stockQty: '', featured: false, status: 'published', images: [] };


// "45,500" -> "45500"; anything else (e.g. decimals) stays invalid and is reported on Save
const plainNumber = (v) => v.replace(/[,\s]/g, '');

const toForm = (p) => ({ ...BLANK, ...p, price: String(p.price), stockQty: String(p.stockQty), highlights: p.highlights ?? [], nameBn: p.nameBn ?? '', descriptionBn: p.descriptionBn ?? '', highlightsBn: p.highlightsBn ?? [], images: p.images ?? [] });

// Create (id undefined) or edit a product
export default function ProductForm({ id }) {
  const { product, ready } = useProductById(id);
  const t = useT();

  if (id && !ready) return <div className="h-96 animate-pulse rounded-xl bg-white" aria-label={t('Loading product')} />;
  if (id && !product) return <NotFound />;
  // key: re-mount the form when switching products
  return <Editor key={id ?? 'new'} initial={product ? toForm(product) : BLANK} id={id} />;
}

function NotFound() {
  const href = useAdminHref();
  const t = useT();
  return (
    <Card bodyClassName="p-0">
      <EmptyState icon="box" title={t('Product not found')} description={t('It may have been deleted.')} action={<Button href={href('/products')} variant="secondary">{t('Back to products')}</Button>} />
    </Card>
  );
}

function Editor({ initial, id }) {
  const router = useRouter();
  const href = useAdminHref();
  const toast = useToast();
  const t = useT();
  const uiLang = useLang();
  const { categories } = useCategories({ admin: true });
  const [textLang, setTextLang] = useState('en');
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
    if (!form.name.trim()) e.name = t('Enter a product name.');
    if (form.slug.trim() && !slugify(form.slug)) e.slug = t('Use English letters, numbers and dashes — or leave empty to create one automatically.');
    if (!form.categoryId) e.categoryId = t('Choose a category.');
    if (!/^\d+$/.test(plainNumber(form.price))) e.price = form.price.includes('.') ? t('Prices are in whole taka — remove the decimals (e.g. 45500).') : t('Enter a price in taka, e.g. 45500.');
    if (!/^\d+$/.test(plainNumber(form.stockQty))) e.stockQty = t('Enter how many are in stock as a whole number (0 if none).');
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      if (errs.name || errs.slug) setTextLang('en');
      document.getElementById(Object.keys(errs)[0])?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await saveProduct({ ...form, id, slug: slugify(form.slug), price: plainNumber(form.price), stockQty: plainNumber(form.stockQty) });
      toast({ title: id ? t('Product updated') : t('Product created'), description: saved.status === 'published' ? t('It’s live in the shop.') : t('Saved as draft (hidden from the shop).') });
      router.push(href('/products'));
    } catch (err) {
      setErrors(err.field ? { [err.field]: t(err.message) } : { form: t(err.message) });
      if (err.field === 'name' || err.field === 'slug') setTextLang('en');
      if (err.field) document.getElementById(err.field)?.focus();
      setSaving(false);
    }
  }

  const leave = () => (dirty ? setConfirm('discard') : router.push(href('/products')));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-2">
        <Link href={href('/products')} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800" onClick={(e) => { if (dirty) { e.preventDefault(); setConfirm('discard'); } }}>
          <Icon name="chevronLeft" size={16} /> {t('Products')}
        </Link>
      </div>
      <PageHeader
        title={id ? initial.name || t('Edit product') : t('New product')}
        description={id ? t('Last saved {date}', { date: initial.updatedAt ? new Date(initial.updatedAt).toLocaleString(uiLang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : '' }) : t('Fill in the details, then save.')}
        actions={
          id && initial.status === 'published' && (
            <Button variant="secondary" icon="external" href={`/shop/${initial.slug}`} target="_blank" rel="noopener">{t('View in shop')}</Button>
          )
        }
      />

      {errors.form && <Alert tone="error" className="mb-6">{errors.form}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card title={t('Details')} actions={<LangTabs value={textLang} onChange={setTextLang} bnFilled={!!form.nameBn.trim()} />}>
            {textLang === 'en' ? (
            <div className="space-y-5">
              <Input id="name" label={t('Name')} required value={form.name} onChange={set('name')} error={errors.name} placeholder={t('e.g. Standard Kit')} maxLength={80} />
              <Field id="slug" label={t('URL')} hint={form.slug ? t('The web address of the product page. Letters, numbers and dashes.') : t('Filled in from the name. For names in Bangla, an address is created automatically when you save.')} error={errors.slug}>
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
              <Textarea id="description" label={t('Short description')} value={form.description} onChange={set('description')} rows={3} maxLength={300} hint={t('{count}/300 · Shown on the product card and page.', { count: String(form.description.length) })} />
              <ListEditor id="highlights" label={t('Key features')} items={form.highlights} onChange={set('highlights')} placeholder={t('e.g. 1-year local warranty')} hint={t('Shown as a ✓ list on the product page. Press Enter to add.')} />
            </div>
            ) : (
            <div className="space-y-5" lang="bn">
              <Alert tone="info">{t('Shown when a visitor picks বাংলা on the website. Empty = English is shown.')}</Alert>
              <Input id="nameBn" label={t('Name in Bangla')} value={form.nameBn} onChange={set('nameBn')} placeholder={form.name} maxLength={80} />
              <Textarea id="descriptionBn" label={t('Description in Bangla')} value={form.descriptionBn} onChange={set('descriptionBn')} rows={3} maxLength={300} placeholder={form.description} hint={t('{count}/300 · Empty = English is shown.', { count: String(form.descriptionBn.length) })} />
              <ListEditor id="highlightsBn" label={t('Key features in Bangla')} items={form.highlightsBn} onChange={set('highlightsBn')} placeholder={form.highlights[0] || t('e.g. 1-year local warranty')} hint={t('Empty = the English features are shown. Press Enter to add.')} />
            </div>
            )}
          </Card>

          <Card title={t('Images')}>
            <MultiImageUploader images={form.images} onChange={set('images')} onError={(m) => toast({ title: t('Image not added'), description: t(m), tone: 'error' })} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={t('Visibility')}>
            <div className="space-y-5">
              <Toggle label={t('Published')} description={form.status === 'published' ? t('Visible in the shop.') : t('Draft — hidden from the shop.')} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
              <Toggle label={t('Featured')} description={t('Shown first when sorting by Featured.')} checked={form.featured} onChange={set('featured')} />
            </div>
          </Card>

          <Card title={t('Price & stock')}>
            <div className="space-y-5">
              <Field id="price" label={t('Price (৳)')} required error={errors.price} hint={/^\d+$/.test(plainNumber(form.price)) ? t('Shown as {price}', { price: formatPrice(Number(plainNumber(form.price))) }) : t('Whole taka, e.g. 45500 or 45,500')}>
                <input id="price" inputMode="numeric" value={form.price} onChange={(e) => set('price')(e.target.value.replace(/[^\d,.\s]/g, ''))} aria-invalid={!!errors.price} className={inputClass(errors.price)} placeholder="52000" />
              </Field>
              <Field id="stockQty" label={t('Stock quantity')} error={errors.stockQty} required hint={plainNumber(form.stockQty) === '0' ? t('Shows as “Out of stock” and can’t be ordered.') : t('Units available to sell. Use 0 if none.')}>
                <input id="stockQty" inputMode="numeric" value={form.stockQty} onChange={(e) => set('stockQty')(e.target.value.replace(/[^\d,.\s]/g, ''))} aria-invalid={!!errors.stockQty} className={inputClass(errors.stockQty)} />
              </Field>
              {plainNumber(form.stockQty) === '0' && <Badge tone="red">{t('Out of stock')}</Badge>}
            </div>
          </Card>

          <Card title={t('Organization')}>
            <Select id="categoryId" label={t('Category')} required placeholder={t('Choose a category')} value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            <p className="mt-2 text-sm text-slate-500">
              {t('Manage in')} <Link href={href('/categories')} className="font-medium text-amber-700 hover:underline">{t('Categories')}</Link>.
            </p>
          </Card>
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div>
          {id && (
            <Button variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setConfirm('delete')}>{t('Delete')}</Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="hidden text-sm text-slate-500 sm:inline">{t('Unsaved changes')}</span>}
          <Button variant="secondary" onClick={leave}>{t('Cancel')}</Button>
          <Button type="submit" loading={saving} icon="check">{id ? t('Save changes') : t('Create product')}</Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title={t('Delete “{name}”?', { name: initial.name })}
        message={t('It will be removed from the shop. This can’t be undone. To hide it instead, turn off Published.')}
        confirmLabel={t('Delete product')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await deleteProduct(id);
          toast({ title: t('Product deleted'), description: initial.name });
          router.push(href('/products'));
        }}
      />
      <ConfirmDialog
        open={confirm === 'discard'}
        onClose={() => setConfirm(null)}
        title={t('Discard unsaved changes?')}
        message={t('Your changes to this product will be lost.')}
        confirmLabel={t('Discard changes')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => router.push(href('/products'))}
      />
    </form>
  );
}
