'use client';

import { useSettings } from '@/shared/services/contentService';

// Hero title + subtitle (editable in Admin → Site settings)
export default function HeroText({ titleClass, subClass }) {
  const { settings } = useSettings();
  return (
    <>
      <h1 className={titleClass}>{settings.heroTitle}</h1>
      {settings.heroSubtitle && <p className={subClass}>{settings.heroSubtitle}</p>}
    </>
  );
}
