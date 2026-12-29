import { Barlow, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import LegacyStorageCleanup from '@/shared/components/LegacyStorageCleanup';

const barlow = Barlow({ variable: '--font-barlow', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const bengali = Noto_Sans_Bengali({ variable: '--font-bengali', subsets: ['bengali'], weight: ['400', '500', '600', '700'] });

export const metadata = {
  title: 'Starlink Bangladesh – Fast internet, anywhere in Bangladesh',
  description: 'Reliable high-speed internet for homes, businesses and remote sites.',
};

export const viewport = {
  viewportFit: 'cover',
};

// Root layout of the website (the admin dashboard is its own app in admin/)
export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${barlow.variable} ${bengali.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">
        <LegacyStorageCleanup />
        {children}
      </body>
    </html>
  );
}
