'use client';

import Image from 'next/image';
import Link from 'next/link';
import DayScene from './DayScene';
import { useSettings } from '@/shared/services/contentService';
import { SERVICES, SETUP_PROMPT } from '@/user/config/setup';
import nightPhoto from '@/user/assets/hero-night.jpg';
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

// Home page first screen: Home card (top) + Wherever you are card (bottom).
// Start -> setup for Home; Select -> setup for Wherever you are.
export default function ServiceCards() {
  const { settings } = useSettings();

  return (
    <section className={styles.wrap} aria-label="Choose your Starlink service">
      {/* Top card — original hero background */}
      <div className={styles.card}>
        <div className={styles.day} aria-hidden="true">
          <DayScene />
        </div>
        <div className={styles.night}>
          <Image src={nightPhoto} alt="Dusk sky with a line of satellites" fill priority placeholder="blur" sizes="(max-width: 860px) 100vw, 72vw" className={styles.nightImg} />
        </div>

        <div className="min-w-0">
          <h1 className={styles.title}>{settings.heroTitle}</h1>
          {settings.heroSubtitle && <p className={styles.sub}>{settings.heroSubtitle}</p>}
        </div>

        <div>
          <p className="mb-4 text-[clamp(1rem,1.5vw,1.2rem)] font-bold tracking-wide [text-shadow:0_1px_12px_rgba(0,0,0,.45)]">{SETUP_PROMPT}</p>
          <Link
            href="/start?service=home"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-acc px-10 py-4 text-[1.05rem] font-bold text-accink shadow-lg transition-[filter] hover:brightness-[.94] sm:w-auto"
          >
            Start {chevron}
          </Link>
        </div>
      </div>

      {/* Bottom card — one card only */}
      <div className={styles.small}>
        <BoatArt className={styles.smallArt} />
        <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row">
          <h2 className="text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-bold">{SERVICES.anywhere.label}</h2>
          <Link
            href="/start?service=anywhere"
            aria-label={`Select ${SERVICES.anywhere.label}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-5 py-2.5 font-semibold text-slate-900 shadow hover:bg-white/90"
          >
            Select {chevron}
          </Link>
        </div>
        <p className="max-w-xl text-white/90">{SERVICES.anywhere.sub}</p>
      </div>
    </section>
  );
}
