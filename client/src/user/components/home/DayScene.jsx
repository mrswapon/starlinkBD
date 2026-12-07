import styles from './hero.module.css';

// Home card illustration: bright morning — glowing sun, drifting clouds, birds,
// layered green hills with fence posts and the satellite dish (dish position must
// stay at x≈1010, y≈214–318: the signal waves in HeroSky.jsx DishSignal line up with it).
function Cloud({ x, y, s = 1, className }) {
  return (
    <g className={className}>
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
        <ellipse cx="0" cy="0" rx="62" ry="24" />
        <circle cx="-26" cy="-14" r="26" />
        <circle cx="12" cy="-26" r="34" />
        <circle cx="46" cy="-8" r="22" />
      </g>
    </g>
  );
}

export default function DayScene() {
  return (
    <svg viewBox="0 0 1200 760" preserveAspectRatio="xMaxYMax slice">
      <defs>
        <radialGradient id="sunGlow">
          <stop offset="0" stopColor="#fff7d6" stopOpacity="1" />
          <stop offset=".35" stopColor="#ffe08a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd36b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9e6c9" />
          <stop offset="1" stopColor="#8fd1ab" />
        </linearGradient>
        <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fcf8f" />
          <stop offset="1" stopColor="#4fae72" />
        </linearGradient>
        <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f9d63" />
          <stop offset="1" stopColor="#1f6e47" />
        </linearGradient>
      </defs>

      {/* sun: soft pulsing glow + slowly turning rays */}
      <g className={styles.sun}>
        <circle cx="760" cy="165" r="150" fill="url(#sunGlow)" className={styles.sunGlow} />
        <g className={styles.sunRays} stroke="#ffe7a3" strokeWidth="6" strokeLinecap="round" opacity=".55">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="760" y1="83" x2="760" y2="106" transform={`rotate(${i * 30} 760 165)`} />
          ))}
        </g>
        <circle cx="760" cy="165" r="44" fill="#fff3c4" />
      </g>

      {/* clouds drifting across */}
      <Cloud x={620} y={64} s={0.6} className={styles.cloudSlow} />
      <Cloud x={1110} y={92} s={0.62} className={styles.cloudFast} />
      <Cloud x={880} y={318} s={0.42} className={styles.cloudMid} />

      {/* birds */}
      <g className={styles.birds} fill="none" stroke="#24405f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M600 250 q10 -10 20 0 q10 -10 20 0" />
        <path d="M648 228 q7 -7 14 0 q7 -7 14 0" style={{ animationDelay: '-.4s' }} />
      </g>

      {/* hills, back to front */}
      <path d="M0 400 C 180 340, 330 380, 500 350 S 860 300, 1200 330 L1200 760 L0 760 Z" fill="url(#hillFar)" />
      <path d="M0 470 C 260 420, 520 410, 760 372 S 1100 316, 1200 318 L1200 760 L0 760 Z" fill="url(#hillMid)" />
      <g stroke="#ffffff" strokeWidth="3" opacity=".55">
        <line x1="180" y1="452" x2="180" y2="760" />
        <line x1="380" y1="426" x2="380" y2="760" />
        <line x1="580" y1="400" x2="580" y2="760" />
        <line x1="780" y1="370" x2="780" y2="760" />
        <line x1="980" y1="334" x2="980" y2="760" />
      </g>
      <path d="M0 560 C 300 500, 640 500, 900 450 S 1150 420, 1200 418 L1200 760 L0 760 Z" fill="url(#hillNear)" />

      {/* satellite dish */}
      <line x1="1010" y1="262" x2="1010" y2="324" stroke="#475463" strokeWidth="10" />
      <polygon points="900,238 1010,214 1120,238 1010,262" fill="#ffffff" />
      <polygon points="900,238 1010,262 1010,272 900,246" fill="#c9c2b6" />
      <polygon points="1120,238 1010,262 1010,272 1120,246" fill="#e2dccf" />
    </svg>
  );
}
