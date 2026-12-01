// Landscape illustration (hills, fence posts, satellite dish) from the reference
export default function DayScene() {
  return (
    <svg viewBox="0 0 1200 760">
      <polygon points="0,760 0,470 760,360 1200,300 1200,760" fill="#2f4259" />
      <polygon points="0,760 0,520 760,420 1200,360 1200,760" fill="#3b5473" />
      <g stroke="#7e97b4" strokeWidth="3" opacity=".7">
        <line x1="180" y1="470" x2="180" y2="760" />
        <line x1="380" y1="440" x2="380" y2="760" />
        <line x1="580" y1="410" x2="580" y2="760" />
        <line x1="780" y1="380" x2="780" y2="760" />
        <line x1="980" y1="352" x2="980" y2="760" />
      </g>
      <line x1="1010" y1="262" x2="1010" y2="318" stroke="#555d66" strokeWidth="10" />
      <polygon points="900,238 1010,214 1120,238 1010,262" fill="#efeae2" />
      <polygon points="900,238 1010,262 1010,272 900,246" fill="#bdb6aa" />
      <polygon points="1120,238 1010,262 1010,272 1120,246" fill="#d6cfc3" />
    </svg>
  );
}
