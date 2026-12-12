import styles from './heroSky.module.css';

// Decorative pieces for the home first screen (all aria-hidden):
//  - TwilightBackdrop: twilight sky with two glass-building edges rising into it
//    and a "satellite train" (a line of satellites)
//  - Orbits: static gold orbit rings behind the headline
// Only the satellite train moves; it is hidden for reduced-motion visitors.

// Satellite train, like a metro rail: 20 dots close together in one straight line run
// along a faint track (TRAIN_PATH) from the bottom-left up to the right, leave the
// screen, and come round again. Dots share one timing, each a step behind the one ahead.
const TRAIN_PATH = 'M -80 1250 L 2520 470';
const TRAIN_DUR = 16; // seconds for the train to cross
const TRAIN_GAP = 0.22; // seconds between two dots (the spacing of the cars)
const TRAIN = Array.from({ length: 20 }, (_, i) => `-${(4 + i * TRAIN_GAP).toFixed(2)}s`);

export function TwilightBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <svg viewBox="0 0 2422 1442" preserveAspectRatio="xMidYMax slice">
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
        {/* faint rail track + moving satellite train, bottom-left → top-right */}
        <path d={TRAIN_PATH} stroke="#fff" strokeOpacity=".12" strokeWidth="2" strokeDasharray="10 14" fill="none" />
        <g fill="#fff" className={styles.train}>
          {TRAIN.map((begin, i) => (
            <circle key={i} r="5" opacity="0">
              <animateMotion dur={`${TRAIN_DUR}s`} begin={begin} repeatCount="indefinite" path={TRAIN_PATH} />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.04;0.96;1" dur={`${TRAIN_DUR}s`} begin={begin} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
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
      <g transform="rotate(-16 300 300)">
        <path d={a} className={styles.ring} />
      </g>
      <g transform="rotate(14 300 300)">
        <path d={b} className={`${styles.ring} ${styles.ringDim}`} />
      </g>
    </svg>
  );
}
