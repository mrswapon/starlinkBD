'use client';

import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Page section with the reference spacing; band = alternate darker background
// title / lead are translated when they are fixed English texts (e.g. "Your cart")
// level 1 = the page's main heading (shop, cart); home page sections stay h2
export default function Section({ id, band, title, lead, className, children, level = 2 }) {
  const t = useT();
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <section
      id={id}
      className={cn(
        'page-x py-[84px]',
        band && 'border-y border-line bg-band',
        className
      )}
    >
      {title && <Heading className={cn('text-[clamp(1.9rem,3.6vw,2.8rem)] leading-[1.05] font-semibold tracking-[-0.01em]', lead ? 'mb-2.5' : 'mb-8')}>{t(title)}</Heading>}
      {lead && <p className="mb-10 max-w-[60ch] text-mute">{t(lead)}</p>}
      {children}
    </section>
  );
}
