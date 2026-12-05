'use client';

import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// 1 … 4 5 6 … 10  (always first, last, current ±1)
function pageList(page, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (page >= count - 2) [count - 3, count - 2, count - 1].forEach((p) => set.add(p));
  const pages = [...set].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  return pages.flatMap((p, i) => (i && p - pages[i - 1] > 1 ? ['…', p] : [p]));
}

const arrow = (d) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const btn = 'inline-flex h-10 min-w-10 sm:h-11 sm:min-w-11 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors';

// Website pagination: "Showing 1–12 of 128" + Previous · pages · Next
export default function Pagination({ page, pageSize, total, onPageChange }) {
  const t = useT();
  const count = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav aria-label={t('Pagination')} className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
      <p className="text-sm text-mute">{t('Showing {from}–{to} of {total}', { from, to, total })}</p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label={t('Previous page')}
          className={cn(btn, 'gap-1.5 border-line bg-card hover:border-white/30 disabled:pointer-events-none disabled:opacity-40')}
        >
          {arrow('M15 18l-6-6 6-6')}<span className="hidden sm:inline">{t('Previous')}</span>
        </button>
        {pageList(page, count).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-mute" aria-hidden="true">…</span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-label={t('Page {n}', { n: p })}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                btn,
                p === page ? 'border-acc bg-acc text-accink' : 'border-line bg-card hover:border-white/30',
                // phones: only first, current and last page numbers
                p !== page && p !== 1 && p !== count && 'max-sm:hidden'
              )}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page === count}
          aria-label={t('Next page')}
          className={cn(btn, 'gap-1.5 border-line bg-card hover:border-white/30 disabled:pointer-events-none disabled:opacity-40')}
        >
          <span className="hidden sm:inline">{t('Next')}</span>{arrow('M9 18l6-6-6-6')}
        </button>
      </div>
    </nav>
  );
}
