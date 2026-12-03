'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Textarea } from '@/admin/components/ui/Field';
import { Alert, Card, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { ConfirmDialog } from '@/admin/components/ui/Modal';
import { useUnsavedChanges, MoveButtons } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { useSettings, saveSettings, resetContent } from '@/shared/services/contentService';
import { formatDate } from '@/shared/utils/format';
import { useT, useLang } from '@/shared/i18n/createI18n';
import LangTabs from './LangTabs';

// Text fields (have an English and a Bangla version). Mirrors SETTINGS_FIELDS in contentService.
const FIELDS = [
  'phone', 'email', 'office', 'hours', 'heroTitle', 'heroSubtitle', 'setupPrompt', 'anywhereTitle', 'anywhereText',
  'heroHeadline', 'heroPoints', 'plansTitle', 'plansLead', 'storiesTitle', 'storiesLead', 'contactTitle', 'contactLead', 'shopTitle', 'shopLead',
  'orderInfo', 'orderImportant', 'orderArea', 'footerCopyright', 'footerNote',
];
const qa = (list) => (list ?? []).map((f) => ({ q: f.q, a: f.a }));
const pick = (s) => ({
  ...Object.fromEntries(FIELDS.map((f) => [f, s[f] ?? ''])),
  shippingFee: String(s.shippingFee ?? 0),
  deliveryDays: String(s.deliveryDays ?? 5),
  faqs: qa(s.faqs),
  heroQuestions: qa(s.heroQuestions),
  // Bangla versions (empty = the English text is shown on the website)
  bn: { ...Object.fromEntries(FIELDS.map((f) => [f, s.bn?.[f] ?? ''])), faqs: qa(s.bn?.faqs), heroQuestions: qa(s.bn?.heroQuestions) },
});

export default function SettingsForm() {
  const { settings, ready } = useSettings();
  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  return <Editor key={settings.updatedAt} settings={settings} />;
}

function Editor({ settings }) {
  const toast = useToast();
  const t = useT();
  const uiLang = useLang();
  const initial = useMemo(() => pick(settings), [settings]);
  const [form, setForm] = useState(initial);
  const [lang, setLang] = useState('en'); // which language's texts are being edited
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedChanges(dirty && !saving);
  const bn = lang === 'bn';

  // Value + onChange + placeholder for a text field in the current language
  const tx = (key) => ({
    value: bn ? form.bn[key] : form[key],
    onChange: (e) => {
      const value = e.target.value;
      setForm((f) => (bn ? { ...f, bn: { ...f.bn, [key]: value } } : { ...f, [key]: value }));
      setErrors({});
    },
    ...(bn ? { placeholder: form[key], lang: 'bn' } : {}),
  });
  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors({});
  };
  const setList = (key) => (list) => {
    setForm((f) => (bn ? { ...f, bn: { ...f.bn, [key]: list } } : { ...f, [key]: list }));
    setErrors({});
  };
  const list = (key) => (bn ? form.bn[key] : form[key]);
  // Required only for English (Bangla falls back to English)
  const req = !bn;
  const bnHint = bn ? t('Empty = English is shown.') : undefined;

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      toast({ title: t('Settings saved'), description: t('The website is updated.') });
    } catch (err) {
      const message = t(err.message);
      setErrors(err.field ? { [err.field]: message } : { form: message });
      // English problems are fixed on the English tab
      const onBangla = /Bangla/.test(err.message);
      if (!onBangla && bn) setLang('en');
      if (onBangla && !bn) setLang('bn');
      if (err.field) setTimeout(() => document.getElementById(err.field)?.focus(), 0);
    } finally {
      setSaving(false);
    }
  }

  const bnCount = FIELDS.filter((f) => form.bn[f]?.trim()).length;

  return (
    <form onSubmit={save} noValidate>
      <PageHeader title={t('Site settings')} description={t('Contact details and texts used across the website. Last saved {date}.', { date: uiLang === 'bn' ? new Date(settings.updatedAt).toLocaleString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : formatDate(settings.updatedAt, true) })} />

      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <span className="text-sm font-semibold text-slate-700">{t('Website texts in')}</span>
        <LangTabs value={lang} onChange={setLang} />
        <span className="text-sm text-slate-500">
          {bn
            ? t('Editing the Bangla texts. Empty fields show the English text. {count} filled in.', { count: String(bnCount) })
            : t('Editing the English texts. Switch to বাংলা to translate them.')}
        </span>
      </div>

      {errors.form && <Alert tone="error" className="mb-6">{errors.form}</Alert>}
      {bn && (
        <Alert tone="info" className="mb-6">
          {t('Phone, email, shipping fee and delivery time are the same in both languages — change them on the English tab.')}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('Contact details')} description={t('Shown in the Support section.')}>
          <div className="space-y-5">
            {!bn && (
              <>
                <Input id="phone" label={t('Phone / WhatsApp')} value={form.phone} onChange={set('phone')} placeholder="+880 1712 345678" />
                <Input id="email" label={t('Email')} type="email" value={form.email} onChange={set('email')} error={errors.email} />
              </>
            )}
            <Input id="office" label={t('Office address')} {...tx('office')} />
            <Input id="hours" label={t('Support hours')} {...tx('hours')} />
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={t('Home page — first screen')} description={t('Big headline on the left and the checklist along the bottom.')}>
            <div className="space-y-5">
              <Input id="heroHeadline" label={t('Big headline')} {...tx('heroHeadline')} maxLength={60} hint={bnHint} />
              <Textarea id="heroPoints" label={t('Checklist')} rows={4} {...tx('heroPoints')} maxLength={300} hint={t('One item per line. Shown with a tick at the bottom of the first screen.')} />
            </div>
          </Card>
          <Card title={t('Home page — top card')} description={t('The big card on the right (Start button).')}>
            <div className="space-y-5">
              <Input id="heroTitle" label={t('Title')} required={req} {...tx('heroTitle')} error={errors.heroTitle} maxLength={60} hint={bnHint} />
              <Textarea id="heroSubtitle" label={t('Subtitle')} rows={2} {...tx('heroSubtitle')} maxLength={140} />
              <Input id="setupPrompt" label={t('Line above the Start button')} {...tx('setupPrompt')} maxLength={80} />
            </div>
          </Card>
          <Card title={t('Home page — second card')} description={t('The smaller card below it (Select button → Order Mobile).')}>
            <div className="space-y-5">
              <Input id="anywhereTitle" label={t('Title')} required={req} {...tx('anywhereTitle')} error={errors.anywhereTitle} maxLength={40} hint={bnHint} />
              <Textarea id="anywhereText" label={t('Text')} rows={2} {...tx('anywhereText')} maxLength={140} />
            </div>
          </Card>
          {!bn && (
            <Card title={t('Orders')} description={t('Used on the order and checkout pages.')}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input id="shippingFee" label={t('Shipping & handling (৳)')} inputMode="numeric" value={form.shippingFee} onChange={set('shippingFee')} error={errors.shippingFee} hint={t('Added to every order. 0 = free.')} />
                <Input id="deliveryDays" label={t('Delivery time (days)')} inputMode="numeric" value={form.deliveryDays} onChange={set('deliveryDays')} error={errors.deliveryDays} hint={t('Shown as “Delivery in N days.”')} />
              </div>
            </Card>
          )}
          <Card title={t('Footer')}>
            <div className="space-y-5">
              <Input id="footerCopyright" label={t('Copyright line')} {...tx('footerCopyright')} />
              <Textarea id="footerNote" label={t('Legal note')} rows={2} {...tx('footerNote')} hint={t('Add your authorization / reseller statement here before launch.')} />
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={t('Home page sections')} description={t('Headings of the sections below the top cards.')}>
          <div className="space-y-6">
            {[
              ['plans', 'Plans section'],
              ['stories', 'Stories section'],
              ['contact', 'Support section'],
            ].map(([key, label]) => (
              <fieldset key={key} className="space-y-3">
                <legend className="mb-1 text-sm font-semibold text-slate-900">{t(label)}</legend>
                <Input id={`${key}Title`} label={t('Title')} required={req} {...tx(`${key}Title`)} error={errors[`${key}Title`]} maxLength={60} />
                <Textarea id={`${key}Lead`} label={t('Subtitle')} rows={2} {...tx(`${key}Lead`)} maxLength={160} />
              </fieldset>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={t('Shop page')} description={t('Heading at the top of the shop.')}>
            <div className="space-y-3">
              <Input id="shopTitle" label={t('Title')} required={req} {...tx('shopTitle')} error={errors.shopTitle} maxLength={60} />
              <Textarea id="shopLead" label={t('Subtitle')} rows={2} {...tx('shopLead')} maxLength={160} />
            </div>
          </Card>
          <Card title={t('Order page')} description={t('Notes on the “Order Residential / Mobile” page. A blank line starts a new paragraph; {days} inserts the delivery time.', { days: '{days}' })}>
            <div className="space-y-4">
              <Textarea id="orderInfo" label={t('Information')} rows={5} {...tx('orderInfo')} maxLength={1200} />
              <Textarea id="orderImportant" label={t('Important notes (shown in bold)')} rows={5} {...tx('orderImportant')} maxLength={1200} hint={t('ID, name matching and phone number rules.')} />
              <Input id="orderArea" label={t('Service area')} {...tx('orderArea')} maxLength={80} hint={t('Shown under “Fast, reliable internet available at:”')} />
            </div>
          </Card>
        </div>
      </div>

      <Card title={t('Home page — questions')} description={t('Up to 3 buttons under the home page cards. Clicking one shows its answer.')} className="mt-6">
        <QaList key={`hq-${lang}`} id="heroQuestions" items={list('heroQuestions')} hints={bn ? form.heroQuestions : null} onChange={setList('heroQuestions')} error={errors.heroQuestions} max={3} qMax={60} aMax={600} />
      </Card>

      <Card title={t('FAQ')} description={t('Shown on the order and checkout pages. Type {days} to insert the delivery time.', { days: '{days}' })} className="mt-6">
        <QaList key={`faq-${lang}`} id="faqs" items={list('faqs')} hints={bn ? form.faqs : null} onChange={setList('faqs')} error={errors.faqs} max={8} qMax={120} aMax={500} />
      </Card>

      <Card title={t('Demo data')} className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">{t('Until the backend is connected, content is saved in this browser only. Reset puts back the original products, plans, stories and settings.')}</p>
          <Button variant="secondary" icon="trash" className="text-red-600" onClick={() => setConfirmReset(true)}>{t('Reset demo content')}</Button>
        </div>
      </Card>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {dirty && <span className="mr-auto text-sm text-slate-500 sm:mr-0">{t('Unsaved changes')}</span>}
        <Button variant="secondary" onClick={() => setForm(initial)} disabled={!dirty}>{t('Discard')}</Button>
        <Button type="submit" loading={saving} disabled={!dirty} icon="check">{t('Save settings')}</Button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('Reset all demo content?')}
        message={t('All products, categories, plans, stories and settings go back to the starting content. Your changes and uploaded images are removed.')}
        confirmLabel={t('Reset content')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await resetContent();
          toast({ title: t('Demo content reset') });
        }}
      />
    </form>
  );
}

// Editable question + answer list (FAQ and home page questions).
// hints = the English list, shown as placeholders while editing Bangla.
function QaList({ id, items, hints, onChange, error, max, qMax, aMax }) {
  const t = useT();
  const setItem = (i, key, value) => onChange(items.map((f, j) => (j === i ? { ...f, [key]: value } : f)));
  const move = (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };
  return (
    <div id={id} tabIndex={-1} className="outline-none">
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {hints && items.length === 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">
          <span className="flex-1">{t('No Bangla questions yet — the English ones are shown.')}</span>
          {hints.length > 0 && (
            <Button size="sm" variant="secondary" onClick={() => onChange(hints.map(() => ({ q: '', a: '' })))}>
              {t('Translate the {count} English questions', { count: hints.length })}
            </Button>
          )}
        </div>
      )}
      <ol className="space-y-4">
        {items.map((f, i) => (
          <li key={i} className="rounded-lg border border-slate-200 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-700">{t('Question {n}', { n: i + 1 })}</span>
              <span className="flex gap-1">
                <MoveButtons label={t('question {n}', { n: i + 1 })} first={i === 0} last={i === items.length - 1} onUp={() => move(i, -1)} onDown={() => move(i, 1)} />
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={t('Remove question {n}', { n: i + 1 })} />
              </span>
            </div>
            <div className="space-y-3" lang={hints ? 'bn' : undefined}>
              <Input id={`${id}-q-${i}`} label={t('Question')} value={f.q} onChange={(e) => setItem(i, 'q', e.target.value)} maxLength={qMax} placeholder={hints?.[i]?.q} />
              <Textarea id={`${id}-a-${i}`} label={t('Answer')} rows={2} value={f.a} onChange={(e) => setItem(i, 'a', e.target.value)} maxLength={aMax} placeholder={hints?.[i]?.a} />
            </div>
          </li>
        ))}
      </ol>
      <Button variant="secondary" icon="plus" className="mt-4" disabled={items.length >= max} onClick={() => onChange([...items, { q: '', a: '' }])}>
        {t('Add question')}
      </Button>
    </div>
  );
}
