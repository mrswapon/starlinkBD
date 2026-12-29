'use client';

import { useRef } from 'react';
import Section from '@/user/components/ui/Section';
import StoryCover from './StoryCover';
import { useStories, useSettings } from '@/shared/services/contentService';
import { useI18n } from '@/shared/i18n/createI18n';

// Square story cards, view only (not clickable). 4 fit the row on desktop, 2 on tablets,
// 1 + a peek on phones; swipe or use the arrows to scroll left / right.
export default function Stories() {
  const { lang, t } = useI18n();
  const { stories: items } = useStories({ lang });
  const { settings } = useSettings({ lang });
  const rowRef = useRef(null);
  if (!items.length) return null;

  // Arrow buttons move the row by one full "page" of cards
  const scrollRow = (dir) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <Section id="stories" title={settings.storiesTitle} lead={settings.storiesLead}>
      <ul
        ref={rowRef}
        aria-label={settings.storiesTitle}
        className="-mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-4 overflow-x-auto scroll-smooth px-(--gutter) pb-3 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((story) => (
          <li key={story.id} className="w-[78%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]">
            <article className="group relative aspect-square overflow-hidden rounded-3xl border border-line bg-card shadow-lg shadow-black/20 ring-1 ring-white/5">
              <span className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                <StoryCover story={story} sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 25vw" />
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-5">
                <span className="mb-3 block h-1 w-8 rounded-full bg-acc" />
                <h3 className="text-lg leading-snug font-bold text-white">{story.title}</h3>
                {story.caption && <p className="mt-1.5 text-sm leading-snug text-white/80">{story.caption}</p>}
              </span>
            </article>
          </li>
        ))}
      </ul>

      {items.length > 1 && (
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
