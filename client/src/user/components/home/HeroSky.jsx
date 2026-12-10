import styles from './heroSky.module.css';

// Decorative pieces for the home first screen (all aria-hidden):
//  - TwilightBackdrop: twilight sky with two glass-building edges rising into it
//    and a "satellite train" (a line of softly twinkling satellites)
//  - Orbits: gold orbit rings with a satellite circling, behind the headline
// Motion is turned off for visitors who prefer reduced motion (heroSky.module.css).

// 26 satellites on a gentle curve from the left building edge up to the top right.
// Worked out once here (no randomness) so the server and browser draw the same dots.
const TRAIN = Array.from({ length: 26 }, (_, i) => {
  const t = i / 25;
  return {
    cx: Math.round((250 + 2130 * t + Math.sin(i * 2.3) * 16) * 10) / 10,
    cy: Math.round((470 - 240 * t - Math.sin(t * 3) * 24) * 10) / 10,
    delay: `${(i * 0.12).toFixed(2)}s`,
  };
});

export function TwilightBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <svg viewBox="0 0 2422 1442" preserveAspectRatio="xMidYMax slice">
        <g fill="#fff">
          {TRAIN.map((d, i) => (
            <circle key={i} cx={d.cx} cy={d.cy} r="7" className={styles.trainDot} style={{ animationDelay: d.delay }} />
          ))}
        </g>
        {/* glass building edges rising into the twilight sky */}
        <polygon points="0,560 900,1290 900,1442 0,1442" fill="#141f35" />
        <polygon points="2422,1130 820,1290 820,1442 2422,1442" fill="#1d2b46" />
        <g stroke="#55689a" strokeWidth="12" opacity=".6">
          <line x1="240" y1="760" x2="150" y2="1442" />
          <line x1="540" y1="1010" x2="460" y2="1442" />
          <line x1="2110" y1="1180" x2="2080" y2="1442" />
          <line x1="1560" y1="1230" x2="1540" y2="1442" />
        </g>
        <polyline points="0,560 900,1290" stroke="#4a5a85" strokeWidth="20" fill="none" />
        <polyline points="2422,1130 820,1290" stroke="#8da0c8" strokeWidth="14" fill="none" opacity=".75" />
      </svg>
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
