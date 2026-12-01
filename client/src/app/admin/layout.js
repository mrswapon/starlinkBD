import { AdminPathProvider } from '@/admin/context/AdminPathContext';

// Keep admin out of search engines
export const metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

// Reached ONLY through /<ADMIN_PATH> (see src/proxy.js). Direct /admin -> 404.
export default function AdminRootLayout({ children }) {
  const base = `/${process.env.ADMIN_PATH}`;
  return <AdminPathProvider base={base}>{children}</AdminPathProvider>;
}
