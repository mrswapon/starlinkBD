'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DayScene from './DayScene';
import { SkyLayer, Orbits, DishSignal } from './HeroSky';
import { useSettings } from '@/shared/services/contentService';
import { pricingHref } from '@/shared/services/pricingService';
import { useAuth } from '@/user/auth/useAuth';
import { useI18n } from '@/shared/i18n/createI18n';
import { SERVICES } from '@/user/config/setup';
import nightPhoto from '@/user/assets/hero-night.jpg';
import styles from './hero.module.css';

const chevron = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
);

// Boat speeding across the sea — illustration for the "Wherever you are" card.
// Waves scroll backwards (parallax), the boat bobs, foam trails behind it.
const wave = (y, amp) => {
  // one long wave line (period 140) so it can scroll and loop seamlessly
  let d = `M0 ${y} Q35 ${y - amp} 70 ${y}`;
  for (let x = 70; x < 980; x += 70) d += ` T${x + 70} ${y}`;
  return d;
};

function BoatArt({ className }) {
  return (
    <svg viewBox="0 0 560 220" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <g fill="#0f5a4f" opacity=".55">
        <path d="M470 0 C 500 40, 520 60, 560 70 L560 0 Z" />
        <path d="M520 0 C 530 50, 545 90, 560 100 L560 0 Z" />
      </g>

      {/* far wave (slow) */}
      <g className={`${styles.waves} ${styles.wavesFar}`} fill="none" stroke="#7fe0d4" strokeOpacity=".18" strokeWidth="2">
        <path d={wave(128, 10)} />
      </g>
      {/* wave behind the boat */}
      <g className={styles.waves} fill="none" stroke="#7fe0d4" strokeOpacity=".28" strokeWidth="2">
        <path d={wave(152, 12)} />
      </g>

      {/* wake: foam trails streaming out behind the stern */}
      <g className={styles.wake} fill="none" stroke="#e8fbff" strokeLinecap="round">
        <path d="M352 150 C 300 156, 240 150, 150 158" strokeWidth="3" strokeOpacity=".7" />
        <path d="M356 156 C 300 170, 230 172, 120 182" strokeWidth="2" strokeOpacity=".45" />
        <path d="M350 146 C 310 140, 260 138, 190 140" strokeWidth="1.6" strokeOpacity=".35" />
      </g>

      {/* the boat: bobbing + rocking */}
      <g className={styles.boat}>
        <g transform="translate(330 96) rotate(-14)">
          <path d="M0 40 L150 40 L130 62 L18 62 Z" fill="#e9a23b" />
          <path d="M0 40 L150 40 L145 46 L6 46 Z" fill="#f6c65b" />
          <rect x="58" y="16" width="44" height="24" rx="3" fill="#f1efe9" />
          <rect x="64" y="21" width="12" height="9" rx="1.5" fill="#7fb2c9" />
          <rect x="82" y="21" width="12" height="9" rx="1.5" fill="#7fb2c9" />
          <polygon points="70,8 92,4 100,10 78,14" fill="#ece7dd" />
          <rect x="83" y="10" width="3" height="7" fill="#555d66" />
        </g>
        {/* spray under the hull */}
        <g fill="#f2fdff" className={styles.spray}>
          <circle cx="410" cy="140" r="2.4" style={{ '--d': '0s' }} />
          <circle cx="430" cy="134" r="1.8" style={{ '--d': '.35s' }} />
          <circle cx="395" cy="146" r="2" style={{ '--d': '.7s' }} />
          <circle cx="445" cy="130" r="1.5" style={{ '--d': '1.05s' }} />
        </g>
      </g>

      {/* front waves (faster, over the hull's waterline) */}
      <g className={`${styles.waves} ${styles.wavesNear}`} fill="none" stroke="#7fe0d4" strokeOpacity=".32" strokeWidth="2.2">
        <path d={wave(176, 12)} />
      </g>
      <g className={`${styles.waves} ${styles.wavesNearest}`} fill="none" stroke="#7fe0d4" strokeOpacity=".22" strokeWidth="2">
        <path d={wave(204, 10)} />
      </g>
    </svg>
  );
}

// Headline revealed word by word, then a gold shimmer runs across it
function Headline({ text }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <h1 className={styles.headline} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className={`${styles.word} ${i === words.length - 1 && words.length > 1 ? styles.accent : ''}`} aria-hidden="true">
            <span style={{ '--i': i }}>{w}</span>
          </span>
        </Fragment>
      ))}
    </h1>
  );
}

// Address -> pricing. Signed in: go to the pricing page. Guest: sign in first,
// then the login page sends them on to the pricing page (?next=).
function AddressForm() {
  const router = useRouter();
  const { status } = useAuth();
  const { t } = useI18n();
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (address.trim().length < 3) {
      setError(t('Please enter your address.'));
      return;
    }
    const target = pricingHref(address);
    router.push(status === 'guest' ? `/login?next=${encodeURIComponent(target)}` : target);
  }

  return (
    <form onSubmit={submit} noValidate className={styles.addressForm}>
      <label htmlFor="hero-address" className={styles.prompt}>{t('Enter your address to see the pricing')}</label>
      <div className={styles.addressRow}>
        <div className={styles.addressField}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" />
          </svg>
          <input
            id="hero-address"
            value={address}
            onChange={(e) => { setAddress(e.target.value); if (error) setError(''); }}
            autoComplete="street-address"
            placeholder={t('House, road, area, district')}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'hero-address-error' : undefined}
            className={styles.addressInput}
          />
        </div>
        <button type="submit" className={styles.primary}>
          {t('Get Started')} {chevron}
        </button>
      </div>
      {error && <p id="hero-address-error" role="alert" className={styles.addressError}>{error}</p>}
    </form>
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
        const r = el.getBoundingClientRect();
        el.style.setProperty('--gx', `${Math.round(e.clientX - r.left)}px`);
        el.style.setProperty('--gy', `${Math.round(e.clientY - r.top)}px`);
      });
    };
    el.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
    };
  }, [ref]);
}

// Home page first screen: big headline on the left, Home card (Start) +
// Wherever you are card (Select) on the right. Text from Admin → Site settings.
export default function ServiceCards() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  const heroRef = useRef(null);
  useParallax(heroRef);

  return (
    <section ref={heroRef} className={styles.hero} aria-label={t('Choose your Starlink service')}>
      <div className={styles.bgMove} aria-hidden="true">
        <div className={styles.bg}>
          <Image src={nightPhoto} alt="" fill priority placeholder="blur" sizes="100vw" className={styles.bgImg} />
        </div>
      </div>
      <div className={styles.stars} aria-hidden="true" />
      <div className={styles.aurora} aria-hidden="true" />
      <SkyLayer />
      <div className={styles.glow} aria-hidden="true" />
      {/* Earth's horizon with a sunrise flare */}
      <div className={styles.horizon} aria-hidden="true">
        <div className={styles.planet} />
        <div className={styles.flare} />
      </div>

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
            <span className={styles.ring} aria-hidden="true" />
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
            <AddressForm />
          </div>

          {/* Bottom card — Wherever you are */}
          <div className={`${styles.small} ${styles.rise} ${styles.d3}`} onPointerMove={spotlight}>
            <span className={`${styles.ring} ${styles.ringLate}`} aria-hidden="true" />
            <BoatArt className={styles.smallArt} />
            <div className={styles.spot} aria-hidden="true" />
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className={styles.label}>{t('Mobile')}</span>
                <h2 className={styles.smallTitle}>{settings.anywhereTitle}</h2>
              </div>
              <Link
                href="/start?service=anywhere"
                aria-label={`${t('Choose Plan')}: ${settings.anywhereTitle || t(SERVICES.anywhere.label)}`}
                className={styles.secondary}
              >
                {t('Choose Plan')} {chevron}
              </Link>
            </div>
            <p className="max-w-md text-[clamp(1rem,1.15vw,1.15rem)] text-white/85">{settings.anywhereText}</p>
          </div>

        </div>
      </div>

    </section>
  );
}
