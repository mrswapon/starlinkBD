'use client';

import { useMemo, useRef, useState } from 'react';
import ProductCard from './ProductCard';
import Pagination from '@/user/components/ui/Pagination';
import { useProducts, useCategories } from '@/shared/services/contentService';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

const PAGE_SIZE = 12;

const SORTS = {
  featured: { label: 'Featured', fn: (a, b) => Number(!!b.featured) - Number(!!a.featured) || a.sortOrder - b.sortOrder },
  priceAsc: { label: 'Price: low to high', fn: (a, b) => a.price - b.price },
  priceDesc: { label: 'Price: high to low', fn: (a, b) => b.price - a.price },
};

// Category chips + sort + responsive grid (1 → 2 → 3 → 4 columns). Data: Admin → Products / Categories.
export default function ProductGrid() {
  const { lang, t } = useI18n();
  const { products } = useProducts({ lang });
  const { categories } = useCategories({ lang });
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);
  const topRef = useRef(null);

  // Only show categories that have products
  const chips = useMemo(
    () => [{ id: 'all', name: t('All') }, ...categories.filter((c) => products.some((p) => p.categoryId === c.id))],
    [categories, products, t]
  );

  const visible = useMemo(
    () => products.filter((p) => category === 'all' || p.categoryId === category).sort(SORTS[sort].fn),
    [products, category, sort]
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const pageItems = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function goTo(p) {
    setPage(p);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <>
      <div ref={topRef} className="mb-8 flex scroll-mt-28 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label={t('Categories')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {chips.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={category === c.id}
              onClick={() => { setCategory(c.id); setPage(1); }}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                category === c.id ? 'border-acc bg-acc text-accink' : 'border-line bg-card hover:border-white/30'
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-mute">
          {t('Sort')}
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              className="appearance-none rounded-lg border border-line bg-card py-2 pr-9 pl-3 text-ink focus:border-acc focus:outline-none"
            >
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{t(s.label)}</option>)}
            </select>
            <svg className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </span>
        </label>
      </div>

      <p className="mb-4 text-sm text-mute" aria-live="polite">{t(visible.length === 1 ? '{n} product' : '{n} products', { n: visible.length })}</p>

      {visible.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pageItems.map((p) => (
            <li key={p.id}><ProductCard product={p} /></li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-line bg-card p-10 text-center text-mute">{t('No products here yet.')}</p>
      )}

      <Pagination page={current} pageSize={PAGE_SIZE} total={visible.length} onPageChange={goTo} />
    </>
  );
}
