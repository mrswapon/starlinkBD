// Where the Express API runs (server-only — never NEXT_PUBLIC_).
// The browser always calls /api/v1/... on THIS domain; Next.js forwards it.
// Same domain = first-party httpOnly cookies, no CORS (backend.md §1).
const API_ORIGIN = (process.env.API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

// The admin dashboard is a separate Next.js app (admin/) served at the secret path
// /<ADMIN_PATH> on THIS domain: the website forwards that path to it (rewrites below).
// /admin and every other admin-looking URL are 404 here.
const ADMIN_PATH = process.env.ADMIN_PATH; // server-only, never NEXT_PUBLIC_
const ADMIN_ORIGIN = (process.env.ADMIN_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');

// Security headers for every page (backend.md §11). The API sets its own (helmet).
// No full Content-Security-Policy: Next.js inline scripts would need per-request nonces,
// which turns off the cached/prerendered pages. frame-ancestors still blocks clickjacking.
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // HTTPS only (production): browsers remember for a year
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    // admin pages get their own headers from the admin app (no index, no cache)
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  async rewrites() {
    return {
      // checked before the website's own pages
      beforeFiles: [
        { source: '/api/v1/:path*', destination: `${API_ORIGIN}/api/v1/:path*` },
        // admin dashboard (pages + its /_next files, all under the secret path)
        ...(ADMIN_PATH
          ? [
              { source: `/${ADMIN_PATH}`, destination: `${ADMIN_ORIGIN}/${ADMIN_PATH}` },
              { source: `/${ADMIN_PATH}/:path*`, destination: `${ADMIN_ORIGIN}/${ADMIN_PATH}/:path*` },
            ]
          : []),
      ],
    };
  },
  // product / story photos uploaded to Cloudinary (backend.md §8.3)
  images: { remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' }] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: import.meta.dirname, // this app's own folder (the repo root has its own package.json)
    rules: {
      "*.css": {
        // Skip CSS Modules so they keep their scoped class names
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
