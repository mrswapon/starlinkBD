'use client';

import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// − [qty] + control
export default function QtyStepper({ value, onChange, min = 1, max = 10, size = 'md', label = 'Quantity' }) {
  const t = useT();
  const btn = cn(
    'inline-flex items-center justify-center text-lg font-semibold transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35',
    size === 'sm' ? 'h-9 w-9' : 'h-12 w-12'
  );
  return (
    <div role="group" aria-label={t(label)} className="inline-flex items-center overflow-hidden rounded-lg border border-line bg-bg/60">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t('Decrease quantity')}>−</button>
      <span aria-live="polite" className={cn('text-center font-semibold tabular-nums', size === 'sm' ? 'w-8 text-sm' : 'w-10')}>{value}</span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t('Increase quantity')}>+</button>
    </div>
  );
}
