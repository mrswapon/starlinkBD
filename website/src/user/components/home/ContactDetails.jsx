'use client';

import { useSettings } from '@/shared/services/contentService';
import { useI18n } from '@/shared/i18n/createI18n';

const icons = {
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 7l-10 6L2 7" /></>,
  pin: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
};

// Contact panel (editable in Admin → Site settings)
export default function ContactDetails() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  const items = [
    { title: 'Phone / WhatsApp', text: settings.phone, icon: 'phone' },
    { title: 'Email', text: settings.email, icon: 'mail' },
    { title: 'Office', text: settings.office, icon: 'pin' },
  ].filter((i) => i.text);

  return (
    <aside className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#16233a] to-card p-6 sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-acc/15 blur-3xl" />
      <ul className="relative space-y-6">
        {items.map((item) => (
          <li key={item.title} className="flex gap-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-acc/15 text-acc">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {icons[item.icon]}
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block font-bold">{t(item.title)}</span>
              <span className="block break-words text-mute">{item.text}</span>
            </span>
          </li>
        ))}
      </ul>
      {settings.hours && (
        <div className="relative mt-8 border-t border-line pt-6 text-sm text-mute">
          <span className="block font-semibold text-ink">{t('Support hours')}</span>
          {settings.hours}
          <span className="mt-1 block">{t('Help in Bangla and English.')}</span>
        </div>
      )}
    </aside>
  );
}
