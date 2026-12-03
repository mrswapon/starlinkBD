'use client';

import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Page section with the reference spacing; band = alternate darker background
// title / lead are translated when they are fixed English texts (e.g. "Your cart")
export default function Section({ id, band, title, lead, className, children }) {
  const t = useT();
  return (
    <section
      id={id}
      className={cn(
        'px-[clamp(18px,8vw,160px)] py-[84px]',
        band && 'border-y border-line bg-band',
        className
      )}
    >
      {title && <h2 className={cn('text-[clamp(1.9rem,3.6vw,2.8rem)] leading-[1.05] font-semibold tracking-[-0.01em]', lead ? 'mb-2.5' : 'mb-8')}>{t(title)}</h2>}
      {lead && <p className="mb-10 max-w-[60ch] text-mute">{t(lead)}</p>}
      {children}
    </section>
  );
}
