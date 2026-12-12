import { useI18n } from '@/shared/i18n/createI18n';
import { usePlans, useProducts } from '@/shared/services/contentService';

// Labels + badge tones for statuses (always shown as text, never color alone)
export const ORDER_STATUS = {
  pending: ['amber', 'Pending'],
  confirmed: ['blue', 'Confirmed'],
  completed: ['green', 'Completed'],
  cancelled: ['red', 'Cancelled'],
};

export const REQUEST_STATUS = {
  support: { new: ['amber', 'New'], in_progress: ['blue', 'In progress'], resolved: ['green', 'Resolved'] },
  priceCheck: { new: ['amber', 'New'], contacted: ['blue', 'Contacted'], closed: ['green', 'Closed'] },
};

export const ADMIN_STATUS = { active: ['green', 'Active'], invited: ['amber', 'Invited'], disabled: ['gray', 'Deactivated'] };

// "5 min ago", "3 h ago", "2 d ago", then a date. Pass t (useT) to translate.
const same = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : text);
export function timeAgo(iso, t = same, lang = 'en') {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return t('just now');
  if (s < 3600) return t('{n} min ago', { n: Math.floor(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.floor(s / 3600) });
  if (s < 7 * 86400) return t('{n} d ago', { n: Math.floor(s / 86400) });
  return formatDateIn(iso, false, lang);
}

// Date in the admin's language: "3 Dec 2026" / "৩ ডিসে, ২০২৬". lang: 'en' | 'bn'
export function formatDateIn(iso, withTime = false, lang = 'en') {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: lang !== 'bn' } : {}),
  });
}

// Hook for screens: { ago(iso), date(iso, withTime) } in the admin's language
export function useDates() {
  const { t, lang } = useI18n();
  return { ago: (iso) => timeAgo(iso, t, lang), date: (iso, withTime) => formatDateIn(iso, withTime, lang) };
}

// Orders keep the English names they were placed with. In Bangla, show the
// catalog's Bangla name when there is one (matched by product id / plan title).
export function useCatalogNames() {
  const { t, lang } = useI18n();
  const { plans } = usePlans({ all: true });
  const { products } = useProducts({ all: true });
  const planBn = (title) => plans.find((p) => p.title === title)?.titleBn || t(title);
  return {
    plan: (title) => (lang === 'bn' && title ? planBn(title) : title),
    item: (it) => {
      if (lang !== 'bn') return it.name;
      // plan kit line: "<plan> — Starlink kit"
      const plan = !it.productId && plans.find((p) => it.name === `${p.title} — Starlink kit`);
      if (plan) return `${plan.titleBn || t(plan.title)} — ${t('Starlink kit')}`;
      return products.find((p) => p.id === it.productId)?.nameBn || it.name;
    },
  };
}
