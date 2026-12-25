'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Section from '@/user/components/ui/Section';
import { useServices } from '@/shared/services/contentService';
import { useAuth, gateHref } from '@/user/auth/useAuth';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Services the team sells (Admin → Services), shown above Stories.
// The whole card is one big tap target -> /services/<id> (contact + address form).
export default function Services() {
  const { lang, t } = useI18n();
  const { services } = useServices({ lang });
  const { status } = useAuth();
  const rowRef = useRef(null);
  if (!services.length) return null;

  // Arrow buttons move the row by one full "page" of cards
  const scrollRow = (dir) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <Section id="services" title="Services" lead="Choose Service" className="scroll-mt-20">
      <ul
        ref={rowRef}
        aria-label={t('Services')}
        className="-mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-4 overflow-x-auto scroll-smooth px-(--gutter) pt-1 pb-3 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {services.map((s, i) => (
          <li key={s.id} className="w-[72%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
            <Link
              href={gateHref(status, `/services/${s.id}`)}
              aria-label={t('Order {name}', { name: s.name })}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-md shadow-black/20 ring-1 ring-white/5 transition duration-300 hover:-translate-y-1 hover:border-acc/60 hover:shadow-xl hover:shadow-black/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acc"
            >
              {/* photo */}
              <div className="relative aspect-[16/10] overflow-hidden">
                {s.cover ? (
                  <Image
                    src={s.cover}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    unoptimized={s.cover.startsWith('data:')}
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                  />
                ) : (
                  <div aria-hidden="true" className="absolute inset-0 grid place-items-center" style={{ background: 'radial-gradient(120% 90% at 70% 10%, #2f4d7a 0%, #16263f 55%, #0d1522 100%)' }}>
                    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className="text-acc/80">
                      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.6-.6-2.6z" />
                    </svg>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />
                <span className="absolute top-3 left-3 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-black/50 px-2 text-[11px] font-bold tracking-wider text-white backdrop-blur">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="absolute right-3 bottom-3 rounded-full bg-acc px-3 py-1 text-sm font-bold text-accink shadow-lg shadow-black/30">
                  {formatPrice(s.price)}
                </span>
              </div>

              {/* text + action */}
              <div className="flex flex-1 flex-col p-4 pt-3.5">
                <h3 className="text-base leading-snug font-bold">{s.name}</h3>
                {s.description && <p className="mt-1 line-clamp-2 text-[0.82rem] leading-snug text-mute">{s.description}</p>}
                <span className="mt-auto pt-4">
                  <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-acc px-4 py-2 text-sm font-semibold text-accink transition-all group-hover:gap-3 group-hover:brightness-95">
                    {t('Book now')}
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {services.length > 1 && (
        <div className="mt-3 flex justify-end gap-2">
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => scrollRow(dir)}
              aria-label={t(dir < 0 ? 'Previous' : 'Next')}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card transition-colors hover:border-acc/60 hover:text-acc"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
              </svg>
            </button>
          ))}
        </div>
      )}
    </Section>
  );
}
