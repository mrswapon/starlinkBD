'use client';

import { useSettings } from '@/shared/services/contentService';
import { useLang } from '@/shared/i18n/createI18n';

// Footer text (editable in Admin → Site settings)
export default function Footer() {
  const { settings } = useSettings({ lang: useLang() });
  return (
    <footer
      id="company"
      className="mt-auto flex flex-wrap justify-between gap-x-9 gap-y-3.5 px-[clamp(18px,8vw,160px)] py-9 text-[.9rem] text-mute"
    >
      <span>{settings.footerCopyright}</span>
      <span>{settings.footerNote}</span>
    </footer>
  );
}
