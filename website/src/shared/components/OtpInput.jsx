'use client';

import { useRef } from 'react';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// N single-digit boxes. Supports typing, backspace, arrows, paste and SMS/email autofill.
// `value` is a compact digit string ('', '12', '123456').
const TONES = {
  dark: { base: 'bg-bg/60 text-ink caret-acc', idle: 'border-line focus:border-acc', filled: 'border-acc/60 focus:border-acc' },
  light: { base: 'bg-white text-slate-900 caret-amber-600', idle: 'border-slate-300 focus:border-amber-500', filled: 'border-amber-400 focus:border-amber-500' },
};

export default function OtpInput({ value, onChange, onComplete, length = 6, error, disabled, autoFocus, label = 'Verification code', tone = 'dark' }) {
  const tr = useT();
  const t = TONES[tone];
  const refs = useRef([]);

  const focus = (i) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  function commit(next) {
    const clean = next.replace(/\D/g, '').slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
    return clean;
  }

  function handleChange(i, e) {
    const typed = e.target.value.replace(/\D/g, '');
    if (!typed) return;
    const at = Math.min(i, value.length); // no gaps
    if (typed.length > 2) {
      // paste / autofill into one box
      const next = commit(value.slice(0, at) + typed);
      focus(next.length);
      return;
    }
    // replacing an existing digit can yield 2 chars: keep the new one
    const old = value[at];
    const digit = typed.length === 2 && old ? (typed[0] === old ? typed[1] : typed[0]) : typed.at(-1);
    commit(value.slice(0, at) + digit + value.slice(at + 1));
    focus(at + 1);
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (value[i]) {
        onChange(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        onChange(value.slice(0, i - 1) + value.slice(i));
        focus(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focus(Math.min(i + 1, value.length));
    }
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    const next = commit(pasted);
    focus(next.length);
  }

  return (
    <div role="group" aria-label={tr(label)} className="flex justify-between gap-2 sm:gap-3">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={value[i] ?? ''}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          // Clicking past the typed digits jumps to the first empty box (no gaps).
          // Done on click, not focus: programmatic focus runs before React re-renders.
          onClick={() => i > value.length && focus(value.length)}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && i === 0}
          disabled={disabled}
          aria-label={tr('Digit {n} of {length}', { n: i + 1, length })}
          aria-invalid={!!error}
          className={cn(
            'aspect-square w-full min-w-0 rounded-xl border text-center text-2xl font-bold transition-colors focus:outline-none disabled:opacity-60 sm:text-3xl',
            t.base,
            error ? 'border-red-400/70 focus:border-red-500' : value[i] ? t.filled : t.idle
          )}
        />
      ))}
    </div>
  );
}
