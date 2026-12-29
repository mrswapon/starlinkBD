// Round icon above auth headings
const paths = {
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 7l-10 6L2 7" /></>,
  key: <><circle cx="7.5" cy="15.5" r="5.5" /><path d="M21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" /></>,
  lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  check: <path d="M5 12l5 5L20 7" />,
};

export default function AuthBadge({ icon, tone = 'acc' }) {
  return (
    <span className={`mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl ${tone === 'ok' ? 'bg-green-400/15 text-green-300' : 'bg-acc/15 text-acc'}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paths[icon]}
      </svg>
    </span>
  );
}
