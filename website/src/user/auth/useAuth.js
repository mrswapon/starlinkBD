'use client';

import { useSyncExternalStore } from 'react';
import * as authService from './authService';

// Tiny global auth store: every component using useAuth() sees the same state.
// status: 'loading' (first paint / server) -> 'authenticated' | 'guest'

const LOADING = { status: 'loading', user: null };
let state = LOADING;
let started = false;
const listeners = new Set();

function setState(user) {
  state = user ? { status: 'authenticated', user } : { status: 'guest', user: null };
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  if (!started) {
    started = true;
    authService.me().then(setState, () => setState(null));
  }
  return () => listeners.delete(listener);
}

export function useAuth() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => LOADING);
  return {
    ...snapshot,
    login: async (credentials) => setState(await authService.login(credentials)),
    // register does NOT sign in — the email must be verified first
    register: (data) => authService.register(data),
    verifyEmail: async (data) => setState(await authService.verifyEmail(data)),
    logout: async () => {
      await authService.logout();
      setState(null);
    },
  };
}

// Only allow same-site relative redirects (prevents open-redirect via ?next=)
export function safeNext(fallback = '/') {
  if (typeof window === 'undefined') return fallback;
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

// Where an order button should go: signed-in visitors go straight to `target`,
// guests sign in first and come back to `target`. (While the session is still
// loading the checkout form asks for sign-in itself, so `target` is safe.)
export const gateHref = (status, target) => (status === 'guest' ? `/login?next=${encodeURIComponent(target)}` : target);

// Keep ?next= when moving between auth pages
export function withNext(path) {
  if (typeof window === 'undefined') return path;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next) return path;
  return `${path}${path.includes('?') ? '&' : '?'}next=${encodeURIComponent(next)}`;
}
