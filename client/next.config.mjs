// Where the Express API runs (server-only — never NEXT_PUBLIC_).
// The browser always calls /api/v1/... on THIS domain; Next.js forwards it.
// Same domain = first-party httpOnly cookies, no CORS (backend.md §1).
const API_ORIGIN = (process.env.API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

const ADMIN_PATH = process.env.ADMIN_PATH; // server-only (see src/proxy.js)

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
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // the admin panel: never indexed, never cached by shared caches (Cloudflare)
      ...(ADMIN_PATH
        ? [{ source: `/${ADMIN_PATH}/:path*`, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
           { source: `/${ADMIN_PATH}`, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] }]
        : []),
    ];
  },
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${API_ORIGIN}/api/v1/:path*` }];
  },
  // product / story photos uploaded to Cloudinary (backend.md §8.3)
  images: { remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' }] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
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
