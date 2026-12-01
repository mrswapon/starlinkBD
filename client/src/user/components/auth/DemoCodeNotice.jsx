'use client';

import { useSyncExternalStore } from 'react';
import { demoCode, DEMO_CODE_EVENT } from '@/user/auth/authService';

// DEMO ONLY: no email service yet, so show the code on screen.
// With the real API demoCode() returns null and this renders nothing.
export default function DemoCodeNotice({ purpose, email }) {
  const code = useSyncExternalStore(
    (cb) => {
      window.addEventListener(DEMO_CODE_EVENT, cb);
      return () => window.removeEventListener(DEMO_CODE_EVENT, cb);
    },
    () => demoCode(purpose, email),
    () => null
  );

  if (!code) return null;
  return (
    <p className="rounded-lg border border-dashed border-acc/50 bg-acc/10 px-4 py-3 text-sm">
      <span className="font-semibold text-acc">Demo mode:</span> email sending isn’t connected yet. Your code is{' '}
      <span className="font-mono text-base font-bold tracking-[.2em] text-ink">{code}</span>
    </p>
  );
}
