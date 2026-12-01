import { cn } from '@/shared/utils/cn';

// Page section with the reference spacing; band = alternate darker background
export default function Section({ id, band, title, lead, className, children }) {
  return (
    <section
      id={id}
      className={cn(
        'px-[clamp(18px,8vw,160px)] py-[84px]',
        band && 'border-y border-line bg-band',
        className
      )}
    >
      {title && <h2 className={cn('text-[clamp(1.8rem,3.5vw,2.6rem)] leading-[1.15] font-bold', lead ? 'mb-2.5' : 'mb-8')}>{title}</h2>}
      {lead && <p className="mb-10 max-w-[60ch] text-mute">{lead}</p>}
      {children}
    </section>
  );
}
