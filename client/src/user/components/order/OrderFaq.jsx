'use client';

import Link from 'next/link';
import { useSettings } from '@/shared/services/contentService';
import { useI18n } from '@/shared/i18n/createI18n';

// FAQ + contact support block used on the order and checkout pages
export default function OrderFaq() {
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  // Edited in Admin → Site settings → FAQ. {days} = delivery time setting
  const faqs = (settings.faqs ?? []).map((f) => ({ q: f.q, a: f.a.replaceAll('{days}', String(settings.deliveryDays)) }));

  return (
    <div className="rounded-xl border border-line">
      {faqs.length > 0 && (
      <details className="group border-b border-line" open>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-medium [&::-webkit-details-marker]:hidden">
          {t('Frequently Asked Questions')}
          <svg className="transition-transform group-open:rotate-180" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div className="divide-y divide-line border-t border-line">
          {faqs.map((f, i) => (
            <details key={i} className="group/q">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-sm [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg className="shrink-0 transition-transform group-open/q:rotate-90" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
              </summary>
              <p className="px-5 pb-3.5 text-sm text-mute">{f.a}</p>
            </details>
          ))}
        </div>
      </details>
      )}
      <Link href="/#support" className="flex items-center justify-between px-4 py-3.5 text-sm hover:bg-white/5">
        {t('Contact Support')}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" /></svg>
      </Link>
    </div>
  );
}
