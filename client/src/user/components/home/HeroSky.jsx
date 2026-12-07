import styles from './heroSky.module.css';

// Decorative sky effects for the home first screen (all aria-hidden):
//  - a "satellite train" (line of satellites) gliding across the sky
//  - shooting stars now and then
//  - gold orbit rings with a satellite circling, behind the headline
// Turned off for visitors who prefer reduced motion (see heroSky.module.css).

const TRAIN = Array.from({ length: 14 }, (_, i) => i);

export function SkyLayer() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <div className={styles.train}>
        {TRAIN.map((i) => (
          <span key={i} style={{ '--i': i }} />
        ))}
      </div>
      <span className={`${styles.shoot} ${styles.s1}`} />
      <span className={`${styles.shoot} ${styles.s2}`} />
      <span className={`${styles.shoot} ${styles.s3}`} />
    </div>
  );
}

// Orbit rings drawn behind the headline
export function Orbits() {
  const a = 'M 40 300 A 260 92 0 1 1 560 300 A 260 92 0 1 1 40 300';
  const b = 'M 110 300 A 190 66 0 1 0 490 300 A 190 66 0 1 0 110 300';
  return (
    <svg className={styles.orbits} viewBox="0 0 600 600" aria-hidden="true">
      <defs>
        <radialGradient id="sat-glow">
          <stop offset="0" stopColor="#fff6dd" />
          <stop offset=".35" stopColor="#e9c27a" stopOpacity=".9" />
          <stop offset="1" stopColor="#e9c27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="rotate(-16 300 300)">
        <path d={a} className={styles.ring} />
        <circle r="10" fill="url(#sat-glow)" className={styles.sat}>
          <animateMotion dur="18s" repeatCount="indefinite" path={a} />
        </circle>
      </g>
      <g transform="rotate(14 300 300)">
        <path d={b} className={`${styles.ring} ${styles.ringDim}`} />
        <circle r="6" fill="url(#sat-glow)" className={styles.sat}>
          <animateMotion dur="11s" repeatCount="indefinite" path={b} begin="-4s" />
        </circle>
      </g>
    </svg>
  );
}

// Radio waves rising from the dish in the Home card. Same viewBox as
// DayScene so the waves sit right above the dish (x 1010, y 214).
export function DishSignal() {
  return (
    <svg className={styles.signal} viewBox="0 0 1200 760" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <path key={i} d="M 940 196 Q 1010 150 1080 196" style={{ '--i': i }} />
      ))}
    </svg>
  );
}
