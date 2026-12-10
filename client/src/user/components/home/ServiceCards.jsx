'use client';

import { Fragment, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TwilightBackdrop, Orbits } from './HeroSky';
import { useSettings } from '@/shared/services/contentService';
import { pricingHref } from '@/shared/services/pricingService';
import { useAuth } from '@/user/auth/useAuth';
import { useI18n } from '@/shared/i18n/createI18n';
import { SERVICES } from '@/user/config/setup';
import homePhoto from '@/user/assets/home-building.png';
import anywherePhoto from '@/user/assets/anywhere-hills.png';
import styles from './hero.module.css';

const chevron = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
);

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

// Home page first screen: big headline on the left, Home card (Start) +
// Wherever you are card (Select) on the right. Text from Admin → Site settings.
export default function ServiceCards() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });

  return (
    <section className={styles.hero} aria-label={t('Choose your Starlink service')}>
      {/* twilight sky (gradient on .hero) + glass building edges + satellite train */}
      <TwilightBackdrop />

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
          {/* Top card — Home: still photo of the apartment building at dusk (no animation) */}
          <div className={styles.card}>
            <div className={styles.day} aria-hidden="true">
              <Image src={homePhoto} alt="" fill priority placeholder="blur" sizes="(max-width: 960px) 100vw, 50vw" className={styles.dayImg} />
            </div>
            <div className="min-w-0">
              <span className={styles.label}>{t('Residential')}</span>
              <h2 className={styles.title}>{settings.heroTitle}</h2>
              {settings.heroSubtitle && <p className={styles.sub}>{settings.heroSubtitle}</p>}
            </div>
            <AddressForm />
          </div>

          {/* Bottom card — Wherever you are: still photo of green hills (no animation) */}
          <div className={styles.small}>
            <div className={styles.smallArt} aria-hidden="true">
              <Image src={anywherePhoto} alt="" fill placeholder="blur" sizes="(max-width: 960px) 100vw, 50vw" className={styles.smallImg} />
            </div>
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
