'use client';

import { useEffect, useState } from 'react';
import { RESEND_SECONDS } from '@/shared/config/auth';
import { useT } from '@/shared/i18n/createI18n';

// "Didn't get the code? Resend" with a cooldown timer
export default function ResendCode({ onResend, tone = 'dark' }) {
  const light = tone === 'light';
  const t = useT();
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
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
      {sentNote && seconds > 0 && <span className={`mb-1 block ${light ? 'text-green-700' : 'text-green-300'}`}>{t('A new code is on its way.')}</span>}
      {t('Didn’t get the code?')}{' '}
      {seconds > 0 ? (
        <span>{t('Resend in')} <span className={`font-semibold tabular-nums ${light ? 'text-slate-900' : 'text-ink'}`}>0:{String(seconds).padStart(2, '0')}</span></span>
      ) : (
        <button type="button" onClick={handleClick} disabled={sending} className={`font-semibold hover:underline disabled:opacity-60 ${light ? 'text-amber-700' : 'text-acc'}`}>
          {sending ? t('Sending…') : t('Resend code')}
        </button>
      )}
    </p>
  );
}
