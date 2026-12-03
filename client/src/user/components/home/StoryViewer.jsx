'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import StoryCover from './StoryCover';
import { useT } from '@/shared/i18n/createI18n';

const DURATION = 5000; // ms per photo

// Photos of a story (a story with no photos is one gradient slide)
const slidesOf = (story) => (story.images.length ? story.images.map((i) => i.url) : [null]);

const HOLD_MS = 180; // press longer than this = pause, shorter = tap

// Full-screen story player: one progress bar per photo, auto-advance through the
// story's photos then on to the next story.
// Tap left/right = previous/next · press and hold = pause (release resumes)
// Pause button / Space = pause until resumed · arrows · Esc closes.
export default function StoryViewer({ items, startIndex, onClose }) {
  const t = useT();
  const [pos, setPos] = useState({ story: startIndex, slide: 0 });
  const [held, setHeld] = useState(false); // press-and-hold
  const [manual, setManual] = useState(false); // pause button / Space
  const [hidden, setHidden] = useState(false); // browser tab not visible
  const paused = held || manual || hidden;
  const closeRef = useRef(null);
  const posRef = useRef(pos);
  const remaining = useRef(DURATION);
  const story = items[pos.story];
  const slides = slidesOf(story);
  const src = slides[pos.slide];

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  const next = useCallback(() => {
    const p = posRef.current;
    const count = slidesOf(items[p.story]).length;
    if (p.slide < count - 1) setPos({ ...p, slide: p.slide + 1 });
    else if (p.story < items.length - 1) setPos({ story: p.story + 1, slide: 0 });
    else onClose();
  }, [items, onClose]);

  const prev = useCallback(() => {
    const p = posRef.current;
    if (p.slide > 0) setPos({ ...p, slide: p.slide - 1 });
    else if (p.story > 0) setPos({ story: p.story - 1, slide: slidesOf(items[p.story - 1]).length - 1 });
  }, [items]);

  // New photo -> full time again
  useEffect(() => {
    remaining.current = DURATION;
  }, [pos]);

  // Auto-advance; when paused, remember how much time was left
  useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const t = setTimeout(next, remaining.current);
    return () => {
      clearTimeout(t);
      remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [pos, paused, next]);

  // Pause while the browser tab is hidden
  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Keyboard, scroll lock, focus
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === ' ') {
        // Space = pause/play (and must not "click" the focused Close button)
        e.preventDefault();
        if (!e.repeat) setManual((m) => !m);
      }
    };
    const onKeyUp = (e) => e.key === ' ' && e.preventDefault();
    window.addEventListener('keyup', onKeyUp);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [next, prev, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${story.title}${slides.length > 1 ? t(', photo {n} of {total}', { n: pos.slide + 1, total: slides.length }) : ''}`}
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
                      ? { width: '0%', animation: `story-progress ${DURATION}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }
                      : { width: '0%' }
                }
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-3 top-[calc(26px+env(safe-area-inset-top,0px))] flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold text-white/90" aria-live="polite">
            {slides.length > 1 && `${pos.slide + 1} / ${slides.length}`}
            {paused && <span className="rounded-full bg-black/45 px-2 py-0.5 text-xs backdrop-blur">{t('Paused')}</span>}
          </span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setManual((m) => !m)}
              aria-label={manual ? t('Play story') : t('Pause story')}
              aria-pressed={manual}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {manual ? <path d="M7 4.5v15l13-7.5z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
              </svg>
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t('Close story')}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </span>
        </div>

        {/* Tap zones: quick press = previous/next, press and hold = pause */}
        <TapZone label={t('Previous photo')} onTap={prev} onHold={setHeld} className="left-0 w-1/3" />
        <TapZone label={t('Next photo')} onTap={next} onHold={setHeld} className="right-0 w-2/3" />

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
              {t('Learn more')}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// Invisible tap area. Quick press -> onTap. Press and hold -> onHold(true), release -> onHold(false).
function TapZone({ label, onTap, onHold, className }) {
  const hold = useRef({ timer: null, active: false });

  useEffect(() => {
    const h = hold.current;
    return () => clearTimeout(h.timer);
  }, []);

  const start = () => {
    clearTimeout(hold.current.timer);
    hold.current.active = false;
    hold.current.timer = setTimeout(() => {
      hold.current.active = true;
      onHold(true);
    }, HOLD_MS);
  };
  const cancel = () => {
    clearTimeout(hold.current.timer);
    if (hold.current.active) {
      hold.current.active = false;
      onHold(false);
    }
  };
  const end = () => {
    const wasHold = hold.current.active;
    cancel();
    if (!wasHold) onTap();
  };

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={(e) => e.button === 0 && end()}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()} // no long-press menu on phones
      onClick={(e) => e.detail === 0 && onTap()} // keyboard Enter on the button
      className={`absolute top-20 bottom-40 touch-manipulation select-none [-webkit-touch-callout:none] ${className}`}
    />
  );
}
