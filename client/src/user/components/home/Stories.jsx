'use client';

import { useState } from 'react';
import Section from '@/user/components/ui/Section';
import StoryCover from './StoryCover';
import StoryViewer from './StoryViewer';
import { useStories, useSettings } from '@/shared/services/contentService';
import { useI18n } from '@/shared/i18n/createI18n';

// Row of tall story cards (swipe on mobile). Tap one to open the full-screen viewer.
export default function Stories() {
  const [openIndex, setOpenIndex] = useState(null);
  const { lang, t } = useI18n();
  const { stories: items } = useStories({ lang });
  const { settings } = useSettings({ lang });
  if (!items.length) return null;

  return (
    <Section id="stories" title={settings.storiesTitle} lead={settings.storiesLead}>
      {/* Mobile/tablet: swipeable strip bleeding to the screen edge. Desktop (lg+): cards share the row; scrolls if there are many. */}
      <ul className="-mx-[clamp(18px,8vw,160px)] flex snap-x snap-mandatory scroll-px-[clamp(18px,8vw,160px)] gap-4 overflow-x-auto px-[clamp(18px,8vw,160px)] pb-2 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map((story, i) => (
          <li key={story.id} className="w-[min(62vw,240px)] shrink-0 snap-start lg:w-auto lg:min-w-[190px] lg:flex-1">
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              className="group relative block aspect-[9/16] w-full overflow-hidden rounded-xl border border-line text-left"
              aria-label={t('Open story: {title}', { title: story.title })}
            >
              <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                <StoryCover story={story} sizes="240px" />
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              {story.images.length > 1 && (
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold backdrop-blur" aria-label={t('{n} photos', { n: story.images.length })}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
                  {story.images.length}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 p-4">
                <span className="block text-[1.1rem] leading-snug font-bold">{story.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {openIndex !== null && (
        <StoryViewer items={items} startIndex={openIndex} onClose={() => setOpenIndex(null)} />
      )}
    </Section>
  );
}
