import styles from './heroSky.module.css';

// Decorative pieces for the home first screen (all aria-hidden):
//  - TwilightBackdrop: twilight sky with two glass-building edges rising into it
//    and a "satellite train" (a line of satellites)
// Only the satellite train moves; it is hidden for reduced-motion visitors.

// Satellite train, like a metro rail: 20 dots close together in one straight line run
// along TRAIN_PATH from the bottom-left up to the right, leave the
// screen, and come round again. Dots share one timing, each a step behind the one ahead.
const TRAIN_PATH = 'M 441 844 L 2520 220'; // starts at the marked point beside the headline
const TRAIN_DUR = 13.4; // seconds for the train to cross (same speed as before)
const TRAIN_GAP = 0.22; // seconds between two dots (the spacing of the cars)
const TRAIN = Array.from({ length: 20 }, (_, i) => `${(i * TRAIN_GAP).toFixed(2)}s`);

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
        {/* moving satellite train, bottom-left → top-right */}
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
