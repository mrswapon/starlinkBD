'use client';

import { useMemo, useState } from 'react';
import ProductCard from './ProductCard';
import { categories } from '@/user/config/shop';
import { cn } from '@/shared/utils/cn';

const SORTS = {
  featured: { label: 'Featured', fn: (a, b) => Number(!!b.featured) - Number(!!a.featured) },
  priceAsc: { label: 'Price: low to high', fn: (a, b) => a.price - b.price },
  priceDesc: { label: 'Price: high to low', fn: (a, b) => b.price - a.price },
};

// Category chips + sort + responsive grid (1 → 2 → 3 → 4 columns)
export default function ProductGrid({ products }) {
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('featured');

  const visible = useMemo(
    () => products.filter((p) => category === 'all' || p.category === category).sort(SORTS[sort].fn),
    [products, category, sort]
  );

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {categories.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={category === c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                category === c.id ? 'border-acc bg-acc text-accink' : 'border-line bg-card hover:border-white/30'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-mute">
          Sort
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="appearance-none rounded-lg border border-line bg-card py-2 pr-9 pl-3 text-ink focus:border-acc focus:outline-none"
            >
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
            <svg className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </span>
        </label>
      </div>

      <p className="mb-4 text-sm text-mute" aria-live="polite">{visible.length} {visible.length === 1 ? 'product' : 'products'}</p>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((p) => (
          <li key={p.id}><ProductCard product={p} /></li>
        ))}
      </ul>
    </>
  );
}
