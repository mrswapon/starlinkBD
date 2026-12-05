import { AdminPathProvider } from '@/admin/context/AdminPathContext';
import { ToastProvider } from '@/admin/components/ui/Toast';
import AdminI18n from '@/admin/i18n/AdminI18n';

export const metadata = {
  title: { default: 'Admin', template: '%s · StarlinkBD Admin' },
  robots: { index: false, follow: false }, // keep admin out of search engines
};

// Reached ONLY through /<ADMIN_PATH> (see src/proxy.js). Direct /admin -> 404.
// data-admin switches the page to the light admin theme (see globals.css).
export default function AdminRootLayout({ children }) {
  const base = `/${process.env.ADMIN_PATH}`;
  return (
    <div data-admin className="flex min-h-svh flex-1 flex-col bg-slate-100 text-slate-900">
      <AdminPathProvider base={base}>
        <AdminI18n>
          <ToastProvider>{children}</ToastProvider>
        </AdminI18n>
      </AdminPathProvider>
    </div>
  );
}
