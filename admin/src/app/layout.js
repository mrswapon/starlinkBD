import { Barlow, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import { AdminPathProvider } from '@/admin/context/AdminPathContext';
import { ToastProvider } from '@/admin/components/ui/Toast';
import AdminI18n from '@/admin/i18n/AdminI18n';

const barlow = Barlow({ variable: '--font-barlow', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const bengali = Noto_Sans_Bengali({ variable: '--font-bengali', subsets: ['bengali'], weight: ['400', '500', '600', '700'] });

export const metadata = {
  title: { default: 'Admin', template: '%s · StarlinkBD Admin' },
  robots: { index: false, follow: false }, // keep admin out of search engines
};

export const viewport = {
  viewportFit: 'cover',
};

// Admin dashboard root. Reached ONLY at /<ADMIN_PATH> (basePath in next.config.mjs).
// data-admin switches the page to the light admin theme (see globals.css).
export default function AdminRootLayout({ children }) {
  return (
    <html lang="en" className={`${barlow.variable} ${bengali.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">
        <div data-admin className="flex min-h-svh flex-1 flex-col bg-slate-100 text-slate-900">
          <AdminPathProvider>
            <AdminI18n>
              <ToastProvider>{children}</ToastProvider>
            </AdminI18n>
          </AdminPathProvider>
        </div>
      </body>
    </html>
  );
}
