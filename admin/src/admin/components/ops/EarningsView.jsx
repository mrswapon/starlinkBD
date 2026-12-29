'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/admin/components/ui/Icon';
import { Card, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Select } from '@/admin/components/ui/Field';
import SalesChart from './SalesChart';
import PeriodPicker from './PeriodPicker';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useEarnings } from '@/shared/services/opsService';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

const VIEWS = [
  { key: 'day', label: 'Daily' },
  { key: 'month', label: 'Monthly' },
  { key: 'year', label: 'Yearly' },
];

// Admin → Earnings (from the dashboard's "Revenue this month" card).
// Daily = the days of one month, Monthly = the months of one year, Yearly = every year.
export default function EarningsView() {
  const { t, lang } = useI18n();
  const href = useAdminHref();
  const today = new Date();
  const [view, setView] = useState('day');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [day, setDay] = useState(null); // a day picked in the calendar (Daily view)
  const [kind, setKind] = useState('all');
  const [basis, setBasis] = useState('live');
  const e = useEarnings({ view, year, month, kind, basis });

  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const fmtDate = (iso, opts) => new Date(iso).toLocaleDateString(locale, opts);
  const monthName = (y, m, style = 'long') => new Date(y, m, 1).toLocaleDateString(locale, { month: style, year: 'numeric' });
  const label = {
    day: (iso, long) => fmtDate(iso, long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric' }),
    month: (iso, long) => fmtDate(iso, long ? { month: 'long', year: 'numeric' } : { month: 'short' }),
    year: (iso) => fmtDate(iso, { year: 'numeric' }),
  }[view];

  // period navigation (‹ December 2026 ›)
  const isCurrent = view === 'day' ? year === today.getFullYear() && month === today.getMonth() : year === today.getFullYear();
  function shift(dir) {
    setDay(null);
    if (view === 'day') {
      const d = new Date(year, month + dir, 1);
      setYear(d.getFullYear());
      setMonth(d.getMonth());
    } else setYear((y) => y + dir);
  }
  const periodTitle = view === 'day' ? monthName(year, month) : view === 'month' ? String(year).replace(/\d/g, (d) => (lang === 'bn' ? '০১২৩৪৫৬৭৮৯'[d] : d)) : t('All years');
  const prevName = view === 'day' ? (e.partial ? t('same days last month') : t('last month')) : e.partial ? t('same period last year') : t('last year');

  // drill down: a month row opens its days, a year row opens its months
  function open(row) {
    const d = new Date(row.date);
    setDay(null);
    if (view === 'month') {
      setView('day');
      setYear(d.getFullYear());
      setMonth(d.getMonth());
    } else if (view === 'year') {
      setView('month');
      setYear(d.getFullYear());
    }
  }

  const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);
  const tot = e.totals;
  const avg = tot?.orders ? Math.round(tot.revenue / tot.orders) : 0;
  const prevAvg = e.previous?.orders ? Math.round(e.previous.revenue / e.previous.orders) : 0;
  const best = e.rows?.reduce((a, b) => (b.revenue > a.revenue ? b : a), e.rows[0]);
  const picked = view === 'day' && day && e.rows ? e.rows.find((r) => new Date(r.date).getDate() === day) : null;
  const rowsToShow = e.rows ? (view === 'day' ? e.rows.filter((r) => new Date(r.date) <= today) : e.rows).slice().reverse() : [];

  return (
    <>
      <Link href={href()} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <Icon name="chevronLeft" size={16} /> {t('Dashboard')}
      </Link>
      <PageHeader title={t('Earnings')} description={t('Revenue from website orders. Orders count on the day they were placed.')} />

      {/* Controls */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label={t('Show earnings by')} className="inline-flex rounded-lg bg-slate-100 p-1">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={view === v.key}
                onClick={() => { setView(v.key); setDay(null); }}
                className={cn('rounded-md px-4 py-1.5 text-sm font-semibold transition-colors', view === v.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}
              >
                {t(v.label)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {view !== 'year' && (
              <button type="button" onClick={() => shift(-1)} aria-label={view === 'day' ? t('Previous month') : t('Previous year')} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
                <Icon name="chevronLeft" size={18} />
              </button>
            )}
            {view === 'year' ? (
              <p className="min-w-36 text-center font-semibold text-slate-900" aria-live="polite">{periodTitle}</p>
            ) : (
              <PeriodPicker
                mode={view}
                year={year}
                month={month}
                day={day}
                firstYear={e.years?.[0] ?? today.getFullYear()}
                onPick={(p) => {
                  setYear(p.year);
                  if (p.month !== undefined) setMonth(p.month);
                  setDay(view === 'day' ? p.day ?? null : null);
                }}
              >
                {view === 'day' && day ? fmtDate(new Date(year, month, day).toISOString(), { day: 'numeric', month: 'long', year: 'numeric' }) : periodTitle}
              </PeriodPicker>
            )}
            {view !== 'year' && (
              <button type="button" onClick={() => shift(1)} disabled={isCurrent} aria-label={view === 'day' ? t('Next month') : t('Next year')} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30">
                <Icon name="chevronRight" size={18} />
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select id="earn-kind" aria-label={t('Order type')} value={kind} onChange={(ev) => setKind(ev.target.value)} options={[{ value: 'all', label: t('All orders') }, { value: 'plan', label: t('Plan orders') }, { value: 'shop', label: t('Shop orders') }, { value: 'service', label: t('Service orders') }]} />
          <Select id="earn-basis" aria-label={t('Which orders count')} value={basis} onChange={(ev) => setBasis(ev.target.value)} options={[{ value: 'live', label: t('All except cancelled') }, { value: 'completed', label: t('Completed only') }]} />
        </div>
      </div>

      {!e.ready ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          {/* Totals */}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t('Revenue')} value={formatPrice(tot.revenue)} change={e.previous && change(tot.revenue, e.previous.revenue)} vs={prevName} t={t} strong />
            <Stat label={t('Orders')} value={tot.orders} change={e.previous && change(tot.orders, e.previous.orders)} vs={prevName} t={t} />
            <Stat label={t('Average order')} value={formatPrice(avg)} change={e.previous && change(avg, prevAvg)} vs={prevName} t={t} />
            <Stat label={t('Cancelled')} value={tot.cancelled} sub={tot.cancelledAmount ? t('{amount} not earned', { amount: formatPrice(tot.cancelledAmount) }) : t('No cancelled orders')} t={t} />
          </ul>

          {picked && (
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4" role="status">
              <div>
                <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">{t('Selected day')}</p>
                <p className="text-lg font-bold text-slate-900">{label(picked.date, true)}</p>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <div><dt className="text-slate-500">{t('Revenue')}</dt><dd className="font-bold text-amber-700">{formatPrice(picked.revenue)}</dd></div>
                <div><dt className="text-slate-500">{t('Orders')}</dt><dd className="font-semibold text-slate-900">{picked.orders}</dd></div>
                <div><dt className="text-slate-500">{t('Plans')}</dt><dd className="font-semibold text-slate-900">{formatPrice(picked.plan)}</dd></div>
                <div><dt className="text-slate-500">{t('Shop')}</dt><dd className="font-semibold text-slate-900">{formatPrice(picked.shop)}</dd></div>
                <div><dt className="text-slate-500">{t('Services')}</dt><dd className="font-semibold text-slate-900">{formatPrice(picked.service ?? 0)}</dd></div>
                <div><dt className="text-slate-500">{t('Cancelled')}</dt><dd className="font-semibold text-slate-900">{picked.cancelled}</dd></div>
              </dl>
              <button type="button" onClick={() => setDay(null)} className="ml-auto text-sm font-semibold text-slate-600 hover:text-slate-900 hover:underline">{t('Show whole month')}</button>
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card
              title={view === 'day' ? t('Revenue per day') : view === 'month' ? t('Revenue per month') : t('Revenue per year')}
              description={best?.revenue ? t('Best: {period} · {amount}', { period: label(best.date, true), amount: formatPrice(best.revenue) }) : t('No earnings in this period.')}
            >
              <SalesChart days={e.rows} label={label} title={`${t('Earnings')} — ${periodTitle}`} caption={`${t('Earnings')} — ${periodTitle}`} />
            </Card>

            <Card title={t('Where it came from')} description={periodTitle}>
              <Split plan={tot.plan} shop={tot.shop} service={tot.service ?? 0} t={t} />
            </Card>
          </div>

          {/* Breakdown table */}
          <Card title={t('Breakdown')} description={view === 'day' ? t('Newest first.') : t('Click a row to see it in detail.')} className="mt-6" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">{view === 'day' ? t('Day') : view === 'month' ? t('Month') : t('Year')}</th>
                    <th className="px-5 py-3 text-right">{t('Orders')}</th>
                    <th className="px-5 py-3 text-right">{t('Plans')}</th>
                    <th className="px-5 py-3 text-right">{t('Shop')}</th>
                    <th className="px-5 py-3 text-right">{t('Services')}</th>
                    <th className="px-5 py-3 text-right">{t('Cancelled')}</th>
                    <th className="px-5 py-3 text-right">{t('Revenue')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rowsToShow.map((r) => {
                    const clickable = view !== 'day';
                    return (
                      <tr
                        key={r.date}
                        onClick={clickable ? () => open(r) : undefined}
                        onKeyDown={clickable ? (ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), open(r)) : undefined}
                        tabIndex={clickable ? 0 : undefined}
                        aria-current={picked?.date === r.date ? 'date' : undefined}
                        className={cn(clickable && 'cursor-pointer hover:bg-amber-50/60 focus:bg-amber-50/60 focus:outline-none', !r.orders && !r.cancelled && 'text-slate-400', picked?.date === r.date && 'bg-amber-100/70')}
                      >
                        <td className="px-5 py-3 font-medium whitespace-nowrap text-slate-800">
                          <span className="inline-flex items-center gap-1.5">{label(r.date, true)} {clickable && <Icon name="chevronRight" size={14} className="text-slate-400" />}</span>
                        </td>
                        <td className="px-5 py-3 text-right">{r.orders}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">{r.plan ? formatPrice(r.plan) : '—'}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">{r.shop ? formatPrice(r.shop) : '—'}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">{r.service ? formatPrice(r.service) : '—'}</td>
                        <td className="px-5 py-3 text-right">{r.cancelled || '—'}</td>
                        <td className="px-5 py-3 text-right font-semibold whitespace-nowrap text-slate-900">{formatPrice(r.revenue)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <tr>
                    <td className="px-5 py-3">{t('Total')}</td>
                    <td className="px-5 py-3 text-right">{tot.orders}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">{formatPrice(tot.plan)}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">{formatPrice(tot.shop)}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">{formatPrice(tot.service ?? 0)}</td>
                    <td className="px-5 py-3 text-right">{tot.cancelled}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap text-amber-700">{formatPrice(tot.revenue)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}

function Stat({ label, value, change, vs, sub, strong, t }) {
  return (
    <li className={cn('rounded-xl border bg-white p-5 shadow-sm', strong ? 'border-amber-300' : 'border-slate-200')}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={cn('mt-2 text-3xl font-bold', strong ? 'text-amber-700' : 'text-slate-900')}>{value}</p>
      {change !== null && change !== undefined ? (
        <p className={cn('mt-1 text-sm font-medium', change >= 0 ? 'text-emerald-700' : 'text-red-600')}>
          {change >= 0 ? '▲' : '▼'} {t('{n}% vs {period}', { n: Math.abs(change), period: vs })}
        </p>
      ) : (
        <p className="mt-1 text-sm text-slate-500">{sub ?? ' '}</p>
      )}
    </li>
  );
}

// Plans vs shop vs services: one bar split + amounts (text, not color alone)
function Split({ plan, shop, service, t }) {
  const total = plan + shop + service;
  const pct = (v) => (total ? Math.round((v / total) * 100) : 0);
  const items = [
    { key: 'plan', label: t('Plan orders'), value: plan, color: 'bg-amber-600' },
    { key: 'shop', label: t('Shop orders'), value: shop, color: 'bg-slate-700' },
    { key: 'service', label: t('Service orders'), value: service, color: 'bg-sky-600' },
  ];
  if (!total) return <p className="text-sm text-slate-500">{t('No earnings in this period.')}</p>;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        {items.map((i) => i.value > 0 && <span key={i.key} className={cn(i.color, 'h-full')} style={{ width: `${pct(i.value)}%` }} />)}
      </div>
      <ul className="mt-5 space-y-4">
        {items.map((i) => (
          <li key={i.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-slate-700"><span className={cn('h-2.5 w-2.5 rounded-full', i.color)} />{i.label}</span>
            <span className="text-right">
              <span className="block font-semibold text-slate-900">{formatPrice(i.value)}</span>
              <span className="block text-xs text-slate-500">{t('{n}% of revenue', { n: pct(i.value) })}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
