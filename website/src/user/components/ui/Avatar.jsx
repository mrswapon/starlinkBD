import { cn } from '@/shared/utils/cn';

// Initials avatar (later: show uploaded profile photo if the user has one)
export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase() || '?';
}

export default function Avatar({ name, size = 36, className }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-acc font-bold text-accink', className)}
    >
      {initials(name)}
    </span>
  );
}
