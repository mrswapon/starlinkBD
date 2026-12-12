'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/admin/components/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

const BN = '০১২৩৪৫৬৭৮৯';

// Calendar popover for Admin → Earnings, opened by clicking the period title.
//   mode 'day'   → pick a day (month calendar); the header switches to a month grid
//   mode 'month' → pick a year
// Future days / months / years are disabled.
// onPick({ year, month, day }) — day only in 'day' mode (null when a whole month was picked)
export default function PeriodPicker({ mode, year, month, day, firstYear, onPick, children }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState('days'); // 'days' | 'months' | 'years'
  const [cursor, setCursor] = useState({ year, month });
  const box = useRef(null);
  const today = new Date();
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const num = (n) => (lang === 'bn' ? String(n).replace(/\d/g, (d) => BN[d]) : String(n));

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      setCursor({ year, month });
      setScreen(mode === 'month' ? 'years' : 'days');
    }
    setOpen((o) => !o);
  }
  const pick = (value) => {
    onPick(value);
    setOpen(false);
  };

  const isFuture = (y, m, d) => (d ? new Date(y, m, d) > today : m !== undefined ? new Date(y, m, 1) > today : y > today.getFullYear());
  const moveMonth = (dir) => {
    const d = new Date(cursor.year, cursor.month + dir, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  // ── days grid (weeks start on Saturday, as in Bangladesh) ──
  const first = new Date(cursor.year, cursor.month, 1);
  const lead = (first.getDay() + 1) % 7; // Sat = 0
  const daysIn = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 3 + i).toLocaleDateString(locale, { weekday: 'narrow' })); // 3 Jan 2026 = Saturday

  const yearsFrom = Math.min(firstYear, today.getFullYear() - 11);
  const yearList = Array.from({ length: today.getFullYear() - yearsFrom + 1 }, (_, i) => yearsFrom + i).slice(-12);

  const nav = (label, onPrev, onNext, nextDisabled, onLabel) => (
    <div className="mb-3 flex items-center justify-between">
      <button type="button" onClick={onPrev} aria-label={t('Previous')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Icon name="chevronLeft" size={16} /></button>
      {onLabel ? (
        <button type="button" onClick={onLabel} className="rounded-lg px-3 py-1 font-semibold text-slate-900 hover:bg-slate-100">{label}</button>
      ) : (
        <span className="font-semibold text-slate-900">{label}</span>
      )}
      <button type="button" onClick={onNext} disabled={nextDisabled} aria-label={t('Next')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"><Icon name="chevronRight" size={16} /></button>
    </div>
  );
  const cell = (selected, disabled, isToday) =>
    cn(
      'rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:text-slate-300',
      selected ? 'bg-amber-500 text-white hover:bg-amber-500' : 'text-slate-700 hover:bg-amber-50',
      isToday && !selected && 'ring-1 ring-amber-400 ring-inset',
      disabled && 'hover:bg-transparent'
    );

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('Choose a date')}
        className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg px-3 py-1.5 font-semibold text-slate-900 hover:bg-slate-100"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-amber-600">
          <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span aria-live="polite">{children}</span>
        <Icon name="chevronDown" size={14} className="text-slate-400" />
      </button>

      {open && (
        <div role="dialog" aria-label={t('Choose a date')} className="absolute left-1/2 z-40 mt-2 w-[300px] -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          {screen === 'days' && (
            <>
              {nav(
                new Date(cursor.year, cursor.month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
                () => moveMonth(-1),
                () => moveMonth(1),
                isFuture(cursor.year, cursor.month + 1),
                () => setScreen('months')
              )}
              <div className="grid grid-cols-7 gap-1 text-center">
                {weekdays.map((w, i) => <span key={i} className="pb-1 text-xs font-semibold text-slate-400">{w}</span>)}
                {cells.map((d, i) =>
                  d === null ? (
                    <span key={`x${i}`} />
                  ) : (
                    <button
                      key={d}
                      type="button"
                      disabled={isFuture(cursor.year, cursor.month, d)}
                      onClick={() => pick({ year: cursor.year, month: cursor.month, day: d })}
                      aria-label={new Date(cursor.year, cursor.month, d).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      aria-pressed={day === d && month === cursor.month && year === cursor.year}
                      className={cn('h-9', cell(day === d && month === cursor.month && year === cursor.year, isFuture(cursor.year, cursor.month, d), cursor.year === today.getFullYear() && cursor.month === today.getMonth() && d === today.getDate()))}
                    >
                      {num(d)}
                    </button>
                  )
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <button type="button" onClick={() => pick({ year: cursor.year, month: cursor.month, day: null })} className="text-sm font-semibold text-amber-700 hover:underline">{t('Whole month')}</button>
                <button type="button" onClick={() => pick({ year: today.getFullYear(), month: today.getMonth(), day: today.getDate() })} className="text-sm font-semibold text-slate-600 hover:underline">{t('Today')}</button>
              </div>
            </>
          )}

          {screen === 'months' && (
            <>
              {nav(num(cursor.year), () => setCursor((c) => ({ ...c, year: c.year - 1 })), () => setCursor((c) => ({ ...c, year: c.year + 1 })), cursor.year >= today.getFullYear(), () => setScreen('years'))}
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 12 }, (_, m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={isFuture(cursor.year, m)}
                    onClick={() => (mode === 'day' ? (setCursor({ year: cursor.year, month: m }), setScreen('days')) : pick({ year: cursor.year, month: m }))}
                    className={cn('h-10', cell(cursor.year === year && m === month, isFuture(cursor.year, m), cursor.year === today.getFullYear() && m === today.getMonth()))}
                  >
                    {new Date(cursor.year, m, 1).toLocaleDateString(locale, { month: 'short' })}
                  </button>
                ))}
              </div>
            </>
          )}

          {screen === 'years' && (
            <>
              <p className="mb-3 text-center font-semibold text-slate-900">{t('Choose a year')}</p>
              <div className="grid grid-cols-3 gap-2">
                {yearList.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => (mode === 'month' ? pick({ year: y }) : (setCursor((c) => ({ ...c, year: y })), setScreen('months')))}
                    className={cn('h-10', cell(y === year, false, y === today.getFullYear()))}
                  >
                    {num(y)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
