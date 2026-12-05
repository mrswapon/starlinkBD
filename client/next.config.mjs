// Where the Express API runs (server-only — never NEXT_PUBLIC_).
// The browser always calls /api/v1/... on THIS domain; Next.js forwards it.
// Same domain = first-party httpOnly cookies, no CORS (backend.md §1).
const API_ORIGIN = (process.env.API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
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
