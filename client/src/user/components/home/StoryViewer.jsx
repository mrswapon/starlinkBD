'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import StoryCover from './StoryCover';

const DURATION = 5000; // ms per photo

// Photos of a story (a story with no photos is one gradient slide)
const slidesOf = (story) => (story.images.length ? story.images.map((i) => i.url) : [null]);

// Full-screen story player: one progress bar per photo, auto-advance through the
// story's photos then on to the next story. Tap left/right, arrow keys, Esc to close.
export default function StoryViewer({ items, startIndex, onClose }) {
  const [pos, setPos] = useState({ story: startIndex, slide: 0 });
  const closeRef = useRef(null);
  const story = items[pos.story];
  const slides = slidesOf(story);
  const src = slides[pos.slide];

  const next = useCallback(() => {
    setPos((p) => {
      const count = slidesOf(items[p.story]).length;
      if (p.slide < count - 1) return { ...p, slide: p.slide + 1 };
      if (p.story < items.length - 1) return { story: p.story + 1, slide: 0 };
      onClose();
      return p;
    });
  }, [items, onClose]);

  const prev = useCallback(() => {
    setPos((p) => {
      if (p.slide > 0) return { ...p, slide: p.slide - 1 };
      if (p.story > 0) return { story: p.story - 1, slide: slidesOf(items[p.story - 1]).length - 1 };
      return p;
    });
  }, [items]);

  // Auto-advance
  useEffect(() => {
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [pos, next]);

  // Keyboard, scroll lock, focus
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [next, prev, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${story.title}${slides.length > 1 ? `, photo ${pos.slide + 1} of ${slides.length}` : ''}`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative h-[100svh] w-full overflow-hidden bg-bg sm:h-[min(88vh,820px)] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <StoryCover key={`${story.id}-${pos.slide}`} story={story} src={src} priority sizes="(max-width: 640px) 100vw, 460px" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50" />

        {/* One progress bar per photo of this story */}
        <div className="absolute inset-x-3 top-[calc(12px+env(safe-area-inset-top,0px))] flex gap-1.5">
          {slides.map((_, i) => (
            <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                key={i === pos.slide ? `run-${pos.story}-${pos.slide}` : i}
                className="h-full bg-white"
                style={
                  i < pos.slide
                    ? { width: '100%' }
                    : i === pos.slide
                      ? { width: '0%', animation: `story-progress ${DURATION}ms linear forwards` }
                      : { width: '0%' }
                }
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-3 top-[calc(26px+env(safe-area-inset-top,0px))] flex items-center justify-between">
          <span className="text-sm font-semibold text-white/90">
            {slides.length > 1 && `${pos.slide + 1} / ${slides.length}`}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close story"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* Tap zones */}
        <button type="button" aria-label="Previous photo" onClick={prev} className="absolute top-20 bottom-40 left-0 w-1/3" />
        <button type="button" aria-label="Next photo" onClick={next} className="absolute top-20 right-0 bottom-40 w-2/3" />

        {/* Text */}
        <div className="absolute inset-x-0 bottom-0 p-6 pb-[calc(28px+env(safe-area-inset-bottom,0px))]">
          <h3 className="text-2xl leading-tight font-bold">{story.title}</h3>
          {story.caption && <p className="mt-2 text-white/85">{story.caption}</p>}
          {story.link && (
            <a
              href={story.link}
              onClick={onClose}
              {...(story.link.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="relative z-10 mt-4 inline-block rounded-lg bg-acc px-5 py-2.5 font-semibold text-accink"
            >
              Learn more
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
