import styles from './heroSky.module.css';

// Decorative pieces for the home first screen (all aria-hidden):
//  - TwilightBackdrop: twilight sky with two glass-building edges rising into it
//    (static; the satellite animation was removed)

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
      </svg>

    </div>
  );
}
