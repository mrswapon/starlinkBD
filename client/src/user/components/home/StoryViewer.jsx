'use client';

import { useEffect, useRef, useState } from 'react';
import StoryCover from './StoryCover';

const DURATION = 5000; // ms per story

// Full-screen story player: progress bars, auto-advance, tap left/right, arrow keys, Esc to close.
export default function StoryViewer({ items, startIndex, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const closeRef = useRef(null);
  const story = items[index];

  const next = () => (index < items.length - 1 ? setIndex(index + 1) : onClose());
  const prev = () => setIndex(Math.max(0, index - 1));

  // Auto-advance
  useEffect(() => {
    const t = setTimeout(() => (index < items.length - 1 ? setIndex(index + 1) : onClose()), DURATION);
    return () => clearTimeout(t);
  }, [index, items.length, onClose]);

  // Keyboard, scroll lock, focus
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(items.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [items.length, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={story.title}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative h-[100svh] w-full overflow-hidden bg-bg sm:h-[min(88vh,820px)] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <StoryCover story={story} sizes="(max-width: 640px) 100vw, 460px" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50" />

        {/* Progress bars */}
        <div className="absolute inset-x-3 top-[calc(12px+env(safe-area-inset-top,0px))] flex gap-1.5">
          {items.map((s, i) => (
            <div key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                key={i === index ? `run-${index}` : i}
                className="h-full bg-white"
                style={
                  i < index
                    ? { width: '100%' }
                    : i === index
                      ? { width: '0%', animation: `story-progress ${DURATION}ms linear forwards` }
                      : { width: '0%' }
                }
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-3 top-[calc(26px+env(safe-area-inset-top,0px))] flex items-center justify-between">
          {story.tag ? <span className="rounded-full bg-black/35 px-2.5 py-1 text-xs font-semibold tracking-wide backdrop-blur">{story.tag}</span> : <span />}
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
        <button type="button" aria-label="Previous story" onClick={prev} className="absolute top-20 bottom-40 left-0 w-1/3" />
        <button type="button" aria-label="Next story" onClick={next} className="absolute top-20 right-0 bottom-40 w-2/3" />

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
