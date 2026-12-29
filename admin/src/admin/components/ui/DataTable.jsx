import { Skeleton } from './Display';
import { cn } from '@/shared/utils/cn';

// columns: [{ key, header, render?(row), className?, align?: 'right', primary?: true, hideOnMobile?: true }]
// Desktop (md+): a table. Mobile: one card per row (primary column as the card title).
export default function DataTable({ columns, rows, rowKey = 'id', loading, empty, caption, onRowClick }) {
  const value = (col, row) => (col.render ? col.render(row) : row[col.key]);
  const primary = columns.find((c) => c.primary) ?? columns[0];

  if (loading) {
    return (
      <div className="space-y-3 p-5" aria-label="Loading">
        {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    );
  }
  if (!rows.length) return empty ?? null;

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn('px-5 py-3 whitespace-nowrap', c.align === 'right' && 'text-right', c.className)}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr
                key={row[rowKey]}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn('text-slate-700', onRowClick && 'cursor-pointer hover:bg-slate-50')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-5 py-3.5', c.align === 'right' && 'text-right', c === primary && 'font-medium text-slate-900', c.className)}>
                    {value(c, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((row) => (
          <li
            key={row[rowKey]}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn('space-y-2 p-4', onRowClick && 'cursor-pointer active:bg-slate-50')}
          >
            <div className="font-semibold text-slate-900">{value(primary, row)}</div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {columns.filter((c) => c !== primary && !c.hideOnMobile).map((c) => (
                <div key={c.key} className="contents">
                  <dt className="text-slate-500">{c.header}</dt>
                  <dd className="text-right text-slate-800">{value(c, row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
