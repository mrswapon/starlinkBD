// The admin dashboard is its own Next.js app ("zone"), served ONLY under the secret
// path: https://yourdomain.com/<ADMIN_PATH>/...  The website app forwards that path
// here (website/next.config.mjs). Every admin page and file lives under basePath,
// so nothing of the admin is reachable at any other address.
const ADMIN_PATH = process.env.ADMIN_PATH; // server-only, never NEXT_PUBLIC_
if (!ADMIN_PATH) throw new Error('Set ADMIN_PATH in admin/.env.local (the same value as in website/.env.local and backend/.env).');

// Where the Express API runs. When the admin is opened through the website, the
// website forwards /api/v1; this rewrite covers opening the admin app directly.
const API_ORIGIN = (process.env.API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // never indexed, never kept by shared caches (Cloudflare)
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'Cache-Control', value: 'private, no-store' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: `/${ADMIN_PATH}`,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${API_ORIGIN}/api/v1/:path*`, basePath: false }];
  },
  // product / story photos uploaded to Cloudinary
  images: { remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' }] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: import.meta.dirname, // this app's own folder (the repo root has its own package.json)
    rules: {
      '*.css': {
        // Skip CSS Modules so they keep their scoped class names
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
