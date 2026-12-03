'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import DayScene from './DayScene';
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
            <h2 id="hero-answer-title" className="text-xl font-bold">{item.q}</h2>
            <button type="button" onClick={onClose} aria-label={t('Close')} className="-m-1 rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <Paragraphs text={item.a} className="mt-3 space-y-3 text-white/80" />
          <Link href="/start?service=home" onClick={onClose} className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-2.5 font-semibold text-slate-900 hover:bg-white/90">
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
export default function ServiceCards() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  const [open, setOpen] = useState(null);
  const questions = (settings.heroQuestions ?? []).slice(0, 3);
  const points = (settings.heroPoints ?? '').split('\n').map((p) => p.trim()).filter(Boolean);

  return (
    <section className={styles.hero} aria-label={t('Choose your Starlink service')}>
      <div className={styles.bg} aria-hidden="true">
        <Image src={nightPhoto} alt="" fill priority placeholder="blur" sizes="100vw" className={styles.bgImg} />
      </div>

      <div className={styles.grid}>
        {settings.heroHeadline ? <h1 className={styles.headline}>{settings.heroHeadline}</h1> : <span />}

        <div className={styles.cards}>
          {/* Top card — Home */}
          <div className={styles.card}>
            <div className={styles.day} aria-hidden="true">
              <DayScene />
            </div>
            <div className="min-w-0">
              <h2 className={styles.title}>{settings.heroTitle}</h2>
              {settings.heroSubtitle && <p className={styles.sub}>{settings.heroSubtitle}</p>}
            </div>
            <div>
              {settings.setupPrompt && <p className="mb-3 font-bold tracking-wide [text-shadow:0_1px_12px_rgba(0,0,0,.5)]">{settings.setupPrompt}</p>}
              <Link
                href="/start?service=home"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-white/85 px-8 py-3.5 font-bold text-slate-900 shadow-lg backdrop-blur transition-colors hover:bg-white sm:w-auto"
              >
                {t('Start')} {chevron}
              </Link>
            </div>
          </div>

          {/* Bottom card — Wherever you are */}
          <div className={styles.small}>
            <BoatArt className={styles.smallArt} />
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-[clamp(1.35rem,2.2vw,1.75rem)] leading-tight font-bold">{settings.anywhereTitle}</h2>
              <Link
                href="/start?service=anywhere"
                aria-label={`${t('Select')} ${settings.anywhereTitle || t(SERVICES.anywhere.label)}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-4 py-2 font-semibold text-slate-900 shadow hover:bg-white/90"
              >
                {t('Select')} {chevron}
              </Link>
            </div>
            <p className="max-w-sm text-white/90">{settings.anywhereText}</p>
          </div>

          {questions.length > 0 && (
            <div className={styles.questions}>
              {questions.map((item, i) => (
                <button key={i} type="button" className={styles.question} onClick={() => setOpen(item)} aria-haspopup="dialog">
                  <svg className="shrink-0 opacity-80" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{QUESTION_ICONS[i % QUESTION_ICONS.length]}</svg>
                  <span className="min-w-0">{item.q}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {points.length > 0 ? (
        <ul className={styles.points}>
          {points.map((p) => (
            <li key={p}>{check}{p}</li>
          ))}
        </ul>
      ) : (
        <div className="h-10" />
      )}

      <AnswerDialog item={open} onClose={() => setOpen(null)} />
    </section>
  );
}
