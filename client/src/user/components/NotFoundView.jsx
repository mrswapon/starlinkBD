'use client';

import Link from 'next/link';
import { useT } from '@/shared/i18n/createI18n';

// 404 page text (translated)
export default function NotFoundView() {
  const t = useT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-gray-500">{t('Page not found.')}</p>
      <Link href="/" className="text-blue-600 underline">{t('Go home')}</Link>
    </main>
  );
}
