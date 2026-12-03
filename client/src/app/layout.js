import { Barlow, Noto_Sans_Bengali, Playfair_Display, Noto_Serif_Bengali } from 'next/font/google';
import './globals.css';

const barlow = Barlow({ variable: '--font-barlow', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
// Classic serif for big headlines (home page)
const display = Playfair_Display({ variable: '--font-playfair', subsets: ['latin'], weight: ['500', '600', '700'], style: ['normal', 'italic'] });
const displayBn = Noto_Serif_Bengali({ variable: '--font-serif-bengali', subsets: ['bengali'], weight: ['500', '600', '700'] });
const bengali = Noto_Sans_Bengali({ variable: '--font-bengali', subsets: ['bengali'], weight: ['400', '500', '600', '700'] });

export const metadata = {
  title: 'Starlink Bangladesh – Fast internet, anywhere in Bangladesh',
  description: 'Reliable high-speed internet for homes, businesses and remote sites.',
};

export const viewport = {
  viewportFit: 'cover',
};

// Root layout shared by user site and admin panel — keep it minimal
export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${barlow.variable} ${bengali.variable} ${display.variable} ${displayBn.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
