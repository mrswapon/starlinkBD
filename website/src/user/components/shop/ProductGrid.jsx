'use client';

import { useMemo, useRef, useState } from 'react';
import ProductCard from './ProductCard';
import { useProducts, useCategories } from '@/shared/services/contentService';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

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
  const topRef = useRef(null);
  const rowRef = useRef(null);

  // Only show categories that have products
  const chips = useMemo(
    () => [{ id: 'all', name: t('All') }, ...categories.filter((c) => products.some((p) => p.categoryId === c.id))],
    [categories, products, t]
  );

  const visible = useMemo(
    () => products.filter((p) => category === 'all' || p.categoryId === category).sort(SORTS[sort].fn),
    [products, category, sort]
  );
  // Arrow buttons move the row by one full "page" of cards
  function scrollRow(dir) {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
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
              onClick={() => { setCategory(c.id); }}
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
              onChange={(e) => { setSort(e.target.value); }}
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
        <div className="relative">
          <ul
            ref={rowRef}
            aria-label={t('Products')}
            className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visible.map((p) => (
              <li key={p.id} className="w-[78%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]">
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
          {visible.length > 1 && (
            <div className="mt-2 flex justify-end gap-2">
              {[-1, 1].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => scrollRow(dir)}
                  aria-label={t(dir < 0 ? 'Previous' : 'Next')}
                  className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card transition-colors hover:border-acc/60 hover:text-acc"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="rounded-2xl border border-line bg-card p-10 text-center text-mute">{t('No products here yet.')}</p>
      )}
    </>
  );
}
