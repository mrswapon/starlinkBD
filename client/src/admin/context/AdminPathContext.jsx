'use client';

import { createContext, useContext } from 'react';

// The secret base path is passed in from the admin server layout,
// so it never ends up in the JavaScript bundle (no NEXT_PUBLIC_ variable).
const AdminPathContext = createContext('');

export function AdminPathProvider({ base, children }) {
  return <AdminPathContext.Provider value={base}>{children}</AdminPathContext.Provider>;
}

export function useAdminBase() {
  return useContext(AdminPathContext);
}

// useAdminHref()('/users') -> '/<ADMIN_PATH>/users'
export function useAdminHref() {
  const base = useContext(AdminPathContext);
  return (path = '') => `${base}${path}`;
}

// Only allow redirects that stay inside the admin panel
export function safeAdminNext(base, next) {
  return next && (next === base || next.startsWith(`${base}/`)) && !next.startsWith('//') ? next : base;
}
