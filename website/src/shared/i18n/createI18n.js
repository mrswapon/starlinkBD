'use client';

import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

// Two languages: English (default) and Bangla.
// The code asks for a text by its English key: t('Sign in'). What is shown comes from
// website-all-text.js (this app's folder): its en / bn value, or the key itself when the
// text is not in that file. {name} placeholders are filled from vars.
export const LANGS = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'bn', label: 'বাংলা', short: 'বাং' },
];

const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m)) : text);

// texts = { 'Sign in': { en: 'Sign in', bn: 'সাইন ইন' }, … }
export function translate(texts, lang, text, vars) {
  if (typeof text !== 'string') return text;
  const entry = texts[text];
  const shown = (lang === 'bn' && entry?.bn) || entry?.en || text;
  return fill(shown, vars);
}

// One language store per panel (website and admin remember their own choice)
function createLangStore(storageKey) {
  const listeners = new Set();
  const read = () => {
    try {
      return localStorage.getItem(storageKey) === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  };
  return {
    subscribe(fn) {
      listeners.add(fn);
      const onStorage = (e) => e.key === storageKey && fn();
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(fn);
        window.removeEventListener('storage', onStorage);
      };
    },
    get: read,
    server: () => 'en',
    set(lang) {
      try {
        localStorage.setItem(storageKey, lang === 'bn' ? 'bn' : 'en');
      } catch {
        // storage blocked: language still changes for this page view
      }
      listeners.forEach((fn) => fn());
    },
  };
}

// Context holds the panel's store + dictionary (never changes). Each hook
// subscribes to the store itself, so every component hydrates with the server
// language (English) first — even inside Suspense boundaries that hydrate later —
// and then switches. This avoids hydration mismatches.
const fallbackStore = { subscribe: () => () => {}, get: () => 'en', server: () => 'en', set: () => {} };
const I18nContext = createContext({ store: fallbackStore, dict: {} });

function useStoreLang(store) {
  return useSyncExternalStore(store.subscribe, store.get, store.server);
}

// Builds a Provider for one panel. dict = the app's all-text file
export function createI18nProvider(storageKey, dict) {
  const store = createLangStore(storageKey);
  const value = { store, dict };
  return function I18nProvider({ children }) {
    const lang = useStoreLang(store);
    useEffect(() => {
      document.documentElement.lang = lang;
    }, [lang]);
    return createElement(I18nContext.Provider, { value }, children);
  };
}

export function useI18n() {
  const { store, dict } = useContext(I18nContext);
  const lang = useStoreLang(store);
  const t = useCallback((text, vars) => translate(dict, lang, text, vars), [dict, lang]);
  return useMemo(() => ({ lang, setLang: store.set, t }), [lang, store, t]);
}
export const useT = () => useI18n().t;
export const useLang = () => useI18n().lang;
