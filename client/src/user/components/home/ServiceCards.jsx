'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import DayScene from './DayScene';
import { SkyLayer, Orbits, DishSignal } from './HeroSky';
import { useSettings } from '@/shared/services/contentService';
import { useI18n, useT } from '@/shared/i18n/createI18n';
import { SERVICES } from '@/user/config/setup';
import nightPhoto from '@/user/assets/hero-night.jpg';
import Paragraphs from '@/user/components/ui/Paragraphs';
import styles from './hero.module.css';

const chevron = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
);

// Boat on water — illustration for the "Wherever you are" card
function BoatArt({ className }) {
  return (
    <svg viewBox="0 0 560 220" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <g fill="none" stroke="#7fe0d4" strokeOpacity=".25" strokeWidth="2">
        <path d="M0 150 Q70 138 140 150 T280 150 T420 150 T560 150" />
        <path d="M40 182 Q110 170 180 182 T320 182 T460 182 T600 182" />
        <path d="M-20 205 Q50 195 120 205 T260 205 T400 205 T540 205" />
      </g>
      <g fill="#0f5a4f" opacity=".55">
        <path d="M470 0 C 500 40, 520 60, 560 70 L560 0 Z" />
        <path d="M520 0 C 530 50, 545 90, 560 100 L560 0 Z" />
      </g>
      <g transform="translate(330 96) rotate(-14)">
        <path d="M0 40 L150 40 L130 62 L18 62 Z" fill="#e9a23b" />
        <path d="M0 40 L150 40 L145 46 L6 46 Z" fill="#f6c65b" />
        <rect x="58" y="16" width="44" height="24" rx="3" fill="#f1efe9" />
        <rect x="64" y="21" width="12" height="9" rx="1.5" fill="#7fb2c9" />
        <rect x="82" y="21" width="12" height="9" rx="1.5" fill="#7fb2c9" />
        <polygon points="70,8 92,4 100,10 78,14" fill="#ece7dd" />
        <rect x="83" y="10" width="3" height="7" fill="#555d66" />
      </g>
    </svg>
  );
}

const QUESTION_ICONS = [
  <path key="c" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z M8 9h8 M8 13h5" />,
  <path key="g" d="M12 14l4-4 M3.5 18a9 9 0 1 1 17 0" />,
  <path key="s" d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />,
];

const check = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
);

// Popup with the answer to one of the question buttons
function AnswerDialog({ item, onClose }) {
  const t = useT();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (item && d && !d.open) d.showModal();
    if (!item && d?.open) d.close();
  }, [item]);
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      aria-labelledby="hero-answer-title"
    >
      {item && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="hero-answer-title" className={styles.dialogTitle}>{item.q}</h2>
            <button type="button" onClick={onClose} aria-label={t('Close')} className="-m-1 rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <Paragraphs text={item.a} className="mt-3 space-y-3 text-white/80" />
          <Link href="/start?service=home" onClick={onClose} className={`${styles.primary} mt-6`}>
            {t('Start')} {chevron}
          </Link>
        </div>
      )}
    </dialog>
  );
}

// Home page first screen (reference layout): big headline on the left,
// Home card (Start) + Wherever you are card (Select) on the right,
// question buttons and a checklist below. All text from Admin → Site settings.
// Headline revealed word by word, then a gold shimmer runs across it
function Headline({ text }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <h1 className={styles.headline} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className={styles.word} aria-hidden="true">
            <span style={{ '--i': i }}>{w}</span>
          </span>
        </Fragment>
      ))}
    </h1>
  );
}

// Light that follows the cursor on a card (sets --sx/--sy on the card)
function spotlight(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--sx', `${e.clientX - r.left}px`);
  el.style.setProperty('--sy', `${e.clientY - r.top}px`);
}

// Background drifts slightly with the mouse (desktop, motion allowed only)
function useParallax(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const onMove = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--mx', ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty('--my', ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
      });
    };
    el.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
    };
  }, [ref]);
}

export default function ServiceCards() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  const [open, setOpen] = useState(null);
  const heroRef = useRef(null);
  useParallax(heroRef);
  const questions = (settings.heroQuestions ?? []).slice(0, 3);
  const points = (settings.heroPoints ?? '').split('\n').map((p) => p.trim()).filter(Boolean);

  return (
    <section ref={heroRef} className={styles.hero} aria-label={t('Choose your Starlink service')}>
      <div className={styles.bgMove} aria-hidden="true">
        <div className={styles.bg}>
          <Image src={nightPhoto} alt="" fill priority placeholder="blur" sizes="100vw" className={styles.bgImg} />
        </div>
      </div>
      <div className={styles.stars} aria-hidden="true" />
      <SkyLayer />

      <div className={styles.grid}>
        <div className={styles.intro}>
          <Orbits />
          <p className={`${styles.eyebrow} ${styles.rise} ${styles.d1}`}>{t('Starlink Bangladesh')}</p>
          {settings.heroHeadline && <Headline key={settings.heroHeadline} text={settings.heroHeadline} />}
          <div className={`${styles.ornament} ${styles.rise} ${styles.d3}`} aria-hidden="true">
            <svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" fill="currentColor" /></svg>
          </div>
        </div>

        <div className={styles.cards}>
          {/* Top card — Home */}
          <div className={`${styles.card} ${styles.rise} ${styles.d2}`} onPointerMove={spotlight}>
            <div className={styles.day} aria-hidden="true">
              <DayScene />
              <DishSignal />
            </div>
            <div className={styles.spot} aria-hidden="true" />
            <div className="min-w-0">
              <span className={styles.label}>{t('Residential')}</span>
              <h2 className={styles.title}>{settings.heroTitle}</h2>
              {settings.heroSubtitle && <p className={styles.sub}>{settings.heroSubtitle}</p>}
            </div>
            <div>
              {settings.setupPrompt && <p className={styles.prompt}>{settings.setupPrompt}</p>}
              <Link href="/start?service=home" className={`${styles.primary} w-full sm:w-auto`}>
                {t('Start')} {chevron}
              </Link>
            </div>
          </div>

          {/* Bottom card — Wherever you are */}
          <div className={`${styles.small} ${styles.rise} ${styles.d3}`} onPointerMove={spotlight}>
            <BoatArt className={styles.smallArt} />
            <div className={styles.spot} aria-hidden="true" />
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className={styles.label}>{t('Mobile')}</span>
                <h2 className={styles.smallTitle}>{settings.anywhereTitle}</h2>
              </div>
              <Link
                href="/start?service=anywhere"
                aria-label={`${t('Select')} ${settings.anywhereTitle || t(SERVICES.anywhere.label)}`}
                className={styles.secondary}
              >
                {t('Select')} {chevron}
              </Link>
            </div>
            <p className="max-w-sm text-white/85">{settings.anywhereText}</p>
          </div>

          {questions.length > 0 && (
            <div className={`${styles.questions} ${styles.rise} ${styles.d4}`}>
              {questions.map((item, i) => (
                <button key={i} type="button" className={styles.question} onClick={() => setOpen(item)} aria-haspopup="dialog">
                  <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{QUESTION_ICONS[i % QUESTION_ICONS.length]}</svg>
                  <span className="min-w-0">{item.q}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`${styles.band} ${styles.rise} ${styles.d5}`}>
        {points.length > 0 ? (
          <ul className={styles.points}>
            {points.map((p) => (
              <li key={p}>{check}{p}</li>
            ))}
          </ul>
        ) : (
          <span />
        )}
        <a href="#plans" className={styles.scroll}>
          {t('Explore')}
          <span className={styles.scrollIcon} aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </span>
        </a>
      </div>

      <AnswerDialog item={open} onClose={() => setOpen(null)} />
    </section>
  );
}
