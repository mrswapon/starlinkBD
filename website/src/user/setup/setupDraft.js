'use client';

import { useMemo, useSyncExternalStore } from 'react';

// Small sessionStorage-backed stores for the order flow, so moving between
// pages (and a detour through Sign in) doesn't lose what the visitor chose/typed.
function sessionStore(key, empty) {
  const event = `${key}-change`;
  const read = () => {
    try {
      return sessionStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  };
  const subscribe = (cb) => {
    window.addEventListener(event, cb);
    return () => window.removeEventListener(event, cb);
  };
  return {
    save(value) {
      try {
        sessionStorage.setItem(key, JSON.stringify(value));
      } catch {}
      window.dispatchEvent(new Event(event));
    },
    // merge some fields into what is saved (e.g. the address typed on the home page)
    patch(partial) {
      let current = {};
      try {
        current = JSON.parse(read() || '{}') ?? {};
      } catch {}
      this.save({ ...empty, ...current, ...partial });
    },
    clear() {
      try {
        sessionStorage.removeItem(key);
      } catch {}
      window.dispatchEvent(new Event(event));
    },
    // undefined while rendering on the server, then the saved value (or null)
    useValue() {
      const raw = useSyncExternalStore(subscribe, read, () => undefined);
      return useMemo(() => {
        if (raw === undefined) return undefined;
        try {
          return raw ? { ...empty, ...JSON.parse(raw) } : null;
        } catch {
          return null;
        }
      }, [raw]);
    },
  };
}

// Plan order: which service + plan was chosen on /start
export const orderDraft = sessionStore('sb_order_draft', { service: 'home', planId: '' });

// Checkout form: contact + shipping address (shared by plan and cart checkout)
export const EMPTY_CHECKOUT = {
  email: '', firstName: '', lastName: '', phone: '',
  postcode: '', line1: '', line2: '', line3: '', city: '', district: '',
};
export const checkoutForm = sessionStore('sb_checkout_form', EMPTY_CHECKOUT);
