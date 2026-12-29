'use client';

// Admin links. The secret /<ADMIN_PATH> prefix is added by Next.js itself
// (basePath in next.config.mjs), so links inside the admin are written without it:
//   useAdminHref()('/orders') -> '/orders'  (the browser shows /<ADMIN_PATH>/orders)
// The secret never appears in this code or in any website file.

// Kept so the layout can wrap the admin in one place (nothing to pass any more).
export function AdminPathProvider({ children }) {
  return children;
}

// Admin paths are relative to basePath, so the base is always ''
export function useAdminBase() {
  return '';
}

// useAdminHref()('/users') -> '/users'; useAdminHref()() -> '/' (the dashboard)
export function useAdminHref() {
  return (path = '') => path || '/';
}

// Only allow redirects that stay inside the admin panel (a path, not another site)
export function safeAdminNext(_base, next) {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/';
}
