'use client';

import Link from 'next/link';
import Image from 'next/image';
import BrandMark from '@/shared/components/BrandMark';
import wordmark from '@/shared/assets/wordmark.png';
import { useT } from '@/shared/i18n/createI18n';
import LanguageSwitch from '@/shared/components/LanguageSwitch';

// Translated texts of the sign in / register layout (the layout itself is a server component)
export function AuthAsideText() {
  const t = useT();
  return (
    <>
      <p className="max-w-md text-4xl leading-tight font-bold">{t('Fast internet, anywhere in Bangladesh.')}</p>
      <p className="mt-3 max-w-md text-mute">{t('Homes, businesses, ships and remote sites — one account to order, track and get support.')}</p>
    </>
  );
}

export function AuthTopBar() {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3">
      <Link href="/" aria-label="Starlink Bangladesh" className="flex items-center gap-3"><BrandMark size={34} className="shrink-0" /><Image src={wordmark} alt="" priority className="h-[38px] w-auto" /></Link>
      <div className="flex items-center gap-1">
        <LanguageSwitch />
        <Link href="/" className="text-sm whitespace-nowrap text-mute hover:text-ink">← {t('Back to home')}</Link>
      </div>
    </div>
  );
}
