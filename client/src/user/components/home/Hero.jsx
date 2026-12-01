import Image from 'next/image';
import DayScene from './DayScene';
import CoverageForm from './CoverageForm';
import HeroText from './HeroText';
import nightPhoto from '@/user/assets/hero-night.jpg';
import styles from './hero.module.css';

export default function Hero() {
  return (
    <div className={styles.hero}>
      <div className={styles.day} aria-hidden="true">
        <DayScene />
      </div>

      <div className={styles.night}>
        <Image
          src={nightPhoto}
          alt="Dusk sky with a line of satellites"
          fill
          priority
          placeholder="blur"
          sizes="(max-width: 860px) 100vw, 72vw"
          className={styles.nightImg}
        />
      </div>

      <div className={styles.inner}>
        <HeroText titleClass={styles.title} subClass={styles.sub} />
        <CoverageForm />
      </div>
    </div>
  );
}
