'use client';

import { useSyncExternalStore } from 'react';
import * as service from './adminAuthService';

// Global admin session store. status: 'loading' -> 'authenticated' | 'guest'
const LOADING = { status: 'loading', admin: null };
let state = LOADING;
let started = false;
const listeners = new Set();

function set(admin) {
  state = admin ? { status: 'authenticated', admin } : { status: 'guest', admin: null };
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  if (!started) {
    started = true;
    service.me().then(set, () => set(null));
  }
  return () => listeners.delete(listener);
}

export function useAdminAuth() {
  const snap = useSyncExternalStore(subscribe, () => state, () => LOADING);
  return {
    ...snap,
    // returns { needsCode: true } when the email code step is required
    login: async (credentials) => {
      const result = await service.login(credentials);
      if (result.admin) set(result.admin);
      return result;
    },
    verifyLogin: async (code) => set(await service.verifyLogin(code)),
    updateProfile: async (data) => set(await service.updateProfile(data)),
    logout: async () => {
      try {
        await service.logout();
      } finally {
        set(null);
      }
    },
    // every device, this one included
    logoutAll: async () => {
      try {
        await service.logoutAll();
      } finally {
        set(null);
      }
    },
    hasRole: (...roles) => !!snap.admin && roles.includes(snap.admin.role),
  };
}

export const ROLE_LABELS = { super_admin: 'Super admin', admin: 'Admin' };
