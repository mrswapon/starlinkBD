'use client';

import Icon from './Icon';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// 1 … 4 5 6 … 10
function pages(page, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count));
  const list = [...set].sort((a, b) => a - b);
  return list.flatMap((p, i) => (i && p - list[i - 1] > 1 ? ['…', p] : [p]));
}

export default function Pagination({ page, pageSize, total, onPageChange }) {
  const t = useT();
  const count = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <nav aria-label={t('Pagination')} className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 sm:flex-row">
      <p className="text-sm text-slate-500">
        {t('Showing {range} of {total}', { range: `${from}–${to}`, total })}
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className={cn(btn, 'hover:bg-slate-100')} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label={t('Previous page')}>
          <Icon name="chevronLeft" size={18} />
        </button>
        {pages(page, count).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-slate-400">…</span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(btn, p === page ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100')}
            >
              {p}
            </button>
          )
        )}
        <button type="button" className={cn(btn, 'hover:bg-slate-100')} onClick={() => onPageChange(page + 1)} disabled={page >= count} aria-label={t('Next page')}>
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
    </nav>
  );
}
