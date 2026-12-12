'use client';

import { useEffect } from 'react';

// One-time cleanup: removes what the old browser-only demo kept in localStorage /
// sessionStorage (fake database, demo sessions, demo codes). Keeps the language
// choice (sb_lang, sb_admin_lang) and the cart (sb_cart). Safe to remove after launch.
const OLD_KEYS = ['sb_demo_db', 'sb_demo_otp', 'sb_demo_session', 'sb_demo_accounts', 'sb_admin_demo_pw', 'sb_admin_locks', 'sb_admin_session'];
const OLD_PREFIXES = ['sb_admin_alerts_seen_'];

export default function LegacyStorageCleanup() {
  useEffect(() => {
    try {
      for (const k of OLD_KEYS) localStorage.removeItem(k);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && OLD_PREFIXES.some((p) => k.startsWith(p))) localStorage.removeItem(k);
      }
    } catch {
      // storage blocked — nothing to clean
    }
  }, []);
  return null;
}
