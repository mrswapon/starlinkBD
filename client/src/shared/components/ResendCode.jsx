'use client';

import { useEffect, useState } from 'react';
import { RESEND_SECONDS } from '@/shared/lib/demoOtp';

// "Didn't get the code? Resend" with a cooldown timer
export default function ResendCode({ onResend, tone = 'dark' }) {
  const light = tone === 'light';
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  async function handleClick() {
    setSending(true);
    try {
      await onResend();
      setSentNote(true);
      setSeconds(RESEND_SECONDS);
    } finally {
      setSending(false);
    }
  }

  return (
    <p className={`text-center text-sm ${light ? 'text-slate-500' : 'text-mute'}`} aria-live="polite">
      {sentNote && seconds > 0 && <span className={`mb-1 block ${light ? 'text-green-700' : 'text-green-300'}`}>A new code is on its way.</span>}
      Didn’t get the code?{' '}
      {seconds > 0 ? (
        <span>Resend in <span className={`font-semibold tabular-nums ${light ? 'text-slate-900' : 'text-ink'}`}>0:{String(seconds).padStart(2, '0')}</span></span>
      ) : (
        <button type="button" onClick={handleClick} disabled={sending} className={`font-semibold hover:underline disabled:opacity-60 ${light ? 'text-amber-700' : 'text-acc'}`}>
          {sending ? 'Sending…' : 'Resend code'}
        </button>
      )}
    </p>
  );
}
