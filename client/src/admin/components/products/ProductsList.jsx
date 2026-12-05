'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import DataTable from '@/admin/components/ui/DataTable';
import Pagination from '@/admin/components/ui/Pagination';
import { Badge, Card, EmptyState, PageHeader } from '@/admin/components/ui/Display';
import { SearchInput } from '@/admin/components/ui/Controls';
import { ConfirmDialog } from '@/admin/components/ui/Modal';
import { useToast } from '@/admin/components/ui/Toast';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useProducts, useCategories, deleteProduct } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

const PAGE_SIZE = 10;
const selectCls = 'rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm shadow-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none appearance-none';

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(selectCls, 'w-full')}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-500" />
    </label>
  );
}

export default function ProductsList() {
  const router = useRouter();
  const href = useAdminHref();
  const toast = useToast();
  const t = useT();
  const { products, ready } = useProducts({ all: true });
  const { categories } = useCategories({ admin: true });
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('order');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (!term || p.name.toLowerCase().includes(term) || (p.nameBn ?? '').toLowerCase().includes(term) || p.slug.includes(term)) &&
        (cat === 'all' || p.categoryId === cat) &&
        (status === 'all' || (status === 'out' ? p.stockQty === 0 : p.status === status))
    );
    const sorters = {
      order: (a, b) => a.sortOrder - b.sortOrder,
      name: (a, b) => a.name.localeCompare(b.name),
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price,
      updated: (a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''),
    };
    return list.sort(sorters[sort]);
  }, [products, q, cat, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filterChange = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      header: t('Product'),
      primary: true,
      render: (p) => (
        <span className="flex items-center gap-3">
          <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {p.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail (may be a data URL)
              <img src={p.cover} alt="" className="h-full w-full object-cover" />
            ) : (
              <Icon name="box" size={20} className="m-auto mt-[11px] text-slate-400" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-slate-900">{p.name}</span>
            <span className="block truncate text-xs text-slate-500">/shop/{p.slug}</span>
          </span>
        </span>
      ),
    },
    { key: 'category', header: t('Category'), render: (p) => p.category?.name ?? '—' },
    { key: 'price', header: t('Price'), align: 'right', render: (p) => formatPrice(p.price) },
    {
      key: 'stock',
      header: t('Stock'),
      align: 'right',
      render: (p) => (p.stockQty === 0 ? <Badge tone="red">{t('Out of stock')}</Badge> : <span className={p.stockQty < 5 ? 'font-semibold text-amber-700' : ''}>{p.stockQty}</span>),
    },
    {
      key: 'status',
      header: t('Status'),
      render: (p) => (
        <span className="inline-flex flex-wrap gap-1">
          <Badge tone={p.status === 'published' ? 'green' : 'gray'}>{p.status === 'published' ? t('Published') : t('Draft')}</Badge>
          {p.featured && <Badge tone="amber">{t('Featured')}</Badge>}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">{t('Actions')}</span>,
      align: 'right',
      render: (p) => (
        <span className="inline-flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" icon="edit" href={href(`/products/${p.id}`)} aria-label={t('Edit {name}', { name: p.name })}>{t('Edit')}</Button>
          <Button size="sm" variant="ghost" icon="trash" onClick={() => setToDelete(p)} aria-label={t('Delete {name}', { name: p.name })} className="text-red-600 hover:bg-red-50">
            <span className="sr-only md:not-sr-only">{t('Delete')}</span>
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Products')}
        description={t('Products shown in the website shop.')}
        actions={<Button href={href('/products/new')} icon="plus">{t('Add product')}</Button>}
      />

      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <SearchInput value={q} onChange={filterChange(setQ)} placeholder={t('Search by name or URL')} label={t('Search products')} className="sm:col-span-2 lg:col-span-1" />
          <FilterSelect label={t('Category')} value={cat} onChange={filterChange(setCat)} options={[{ value: 'all', label: t('All categories') }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
          <FilterSelect label={t('Status')} value={status} onChange={filterChange(setStatus)} options={[{ value: 'all', label: t('All statuses') }, { value: 'published', label: t('Published') }, { value: 'draft', label: t('Draft') }, { value: 'out', label: t('Out of stock') }]} />
          <FilterSelect label={t('Sort')} value={sort} onChange={setSort} options={[{ value: 'order', label: t('Shop order') }, { value: 'updated', label: t('Recently updated') }, { value: 'name', label: t('Name A–Z') }, { value: 'priceAsc', label: t('Price: low to high') }, { value: 'priceDesc', label: t('Price: high to low') }]} />
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          loading={!ready}
          caption={t('Products')}
          onRowClick={(p) => router.push(href(`/products/${p.id}`))}
          empty={
            products.length === 0 ? (
              <EmptyState icon="box" title={t('No products yet')} description={t('Add your first product to show it in the shop.')} action={<Button href={href('/products/new')} icon="plus">{t('Add product')}</Button>} />
            ) : (
              <EmptyState icon="search" title={t('No products match')} description={t('Try a different search or filter.')} />
            )
          }
        />
        <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Card>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t('Delete “{name}”?', { name: toDelete?.name })}
        message={t('It will be removed from the shop and from customers’ carts. This can’t be undone. To hide it instead, set it to Draft.')}
        confirmLabel={t('Delete product')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await deleteProduct(toDelete.id);
          toast({ title: t('Product deleted'), description: toDelete.name });
        }}
      />
    </>
  );
}
