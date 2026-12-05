'use client';

import { useState } from 'react';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Revenue per day (single series -> no legend; the card title names it).
// Thin bars (<= 24px) with 4px rounded tops on one baseline, hairline gridlines,
// hover/focus tooltip, and a table for screen readers.
const W = 640;
const H = 220;
const PAD = { top: 16, right: 8, bottom: 28, left: 78 }; // room for "৳300 হাজার"
const BAR = '#d97706'; // amber-600 — validated: lightness, chroma, contrast vs white

function niceMax(v) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
}
const short = (n, t) => (n >= 1000 ? t('{n}k', { n: n >= 100000 ? Math.round(n / 1000) : (n / 1000).toFixed(n % 1000 ? 1 : 0) }) : String(n));
const dayLabel = (iso, opts, lang) => new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', opts);

export default function SalesChart({ days }) {
  const [hover, setHover] = useState(null);
  const { t, lang } = useI18n();
  const max = niceMax(Math.max(...days.map((d) => d.revenue)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / days.length;
  const barW = Math.min(24, slot * 0.6);
  const y = (v) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];
  const best = days.reduce((a, b) => (b.revenue > a.revenue ? b : a), days[0]);
  const h = hover !== null ? days[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('Revenue per day for the last 14 days')}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth="1" />
            <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="#64748b">৳{short(v, t)}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2;
          const top = y(d.revenue);
          const hgt = PAD.top + innerH - top;
          const r = Math.min(4, hgt / 2, barW / 2);
          // rounded top, square base
          const path = hgt > 0
            ? `M${x},${PAD.top + innerH} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${PAD.top + innerH} Z`
            : '';
          return (
            <g key={d.date}>
              {path && <path d={path} fill={BAR} opacity={hover === null || hover === i ? 1 : 0.45} />}
              {/* bigger hit target than the bar */}
              <rect
                x={PAD.left + i * slot}
                y={PAD.top}
                width={slot}
                height={innerH}
                fill="transparent"
                tabIndex={0}
                aria-label={`${dayLabel(d.date, { weekday: 'short', day: 'numeric', month: 'short' }, lang)}: ${formatPrice(d.revenue)}, ${t(d.orders === 1 ? '{n} order' : '{n} orders', { n: d.orders })}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="cursor-default outline-none"
              />
              {(i % 2 === 1 || days.length <= 7) && (
                <text x={PAD.left + i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#64748b">
                  {dayLabel(d.date, { day: 'numeric', month: 'short' }, lang)}
                </text>
              )}
            </g>
          );
        })}
        {/* label only the best day */}
        {best.revenue > 0 && hover === null && (
          <text x={PAD.left + days.indexOf(best) * slot + slot / 2} y={y(best.revenue) - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
            ৳{short(best.revenue, t)}
          </text>
        )}
      </svg>

      {h && (
        <div
          className="pointer-events-none absolute top-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm whitespace-nowrap shadow-lg"
          style={{ left: `${((PAD.left + hover * slot + slot / 2) / W) * 100}%`, transform: `translateX(${hover > days.length / 2 ? '-100%' : '0'})` }}
        >
          <p className="font-semibold text-slate-900">{dayLabel(h.date, { weekday: 'short', day: 'numeric', month: 'short' }, lang)}</p>
          <p className="text-slate-600">{formatPrice(h.revenue)} · {t(h.orders === 1 ? '{n} order' : '{n} orders', { n: h.orders })}</p>
        </div>
      )}

      <table className="sr-only">
        <caption>{t('Revenue per day, last 14 days')}</caption>
        <thead><tr><th>{t('Day')}</th><th>{t('Revenue')}</th><th>{t('Orders')}</th></tr></thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}><td>{dayLabel(d.date, { day: 'numeric', month: 'short' }, lang)}</td><td>{formatPrice(d.revenue)}</td><td>{d.orders}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
