'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Textarea } from '@/admin/components/ui/Field';
import { Alert, Card, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { useUnsavedChanges } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { usePricing, savePricing, quoteFor } from '@/shared/services/pricingService';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

const AMOUNTS = ['kit', 'installation', 'travelInside', 'travelOutside'];
const pick = (p) => ({
  ...Object.fromEntries(AMOUNTS.map((k) => [k, String(p[k] ?? 0)])),
  insideArea: p.insideArea ?? '',
  insideAreaBn: p.insideAreaBn ?? '',
  note: p.note ?? '',
  noteBn: p.noteBn ?? '',
});
const num = (v) => Math.max(0, Math.round(Number(String(v).replace(/[,\s]/g, ''))) || 0);

// Admin → Setup pricing: the prices customers see after typing their address on the home page
export default function PricingForm() {
  const { pricing, ready } = usePricing();
  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  return <Editor key={pricing.updatedAt ?? 'seed'} pricing={pricing} />;
}

function Editor({ pricing }) {
  const t = useT();
  const toast = useToast();
  const initial = useMemo(() => pick(pricing), [pricing]);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedChanges(dirty && !saving);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors({});
  };
  const money = (key, label, hint) => (
    <Input id={key} label={`${label} (৳)`} hint={hint} inputMode="numeric" value={form[key]} onChange={set(key)} error={errors[key]} />
  );

  // live preview with the values being edited
  const preview = { ...pricing, ...form, ...Object.fromEntries(AMOUNTS.map((k) => [k, num(form[k])])) };
  const area = form.insideArea.trim() || t('the main area');
  const examples = [
    { label: t('Address in {area}', { area }), quote: quoteFor(preview, form.insideArea || 'x') },
    { label: t('Address outside {area}', { area }), quote: quoteFor(preview, '__outside__') },
  ];

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await savePricing(form);
      toast({ title: t('Prices saved'), description: t('Customers see the new prices on the website.') });
    } catch (err) {
      setErrors(err.field ? { [err.field]: t(err.message) } : { form: t(err.message) });
      if (err.field) setTimeout(() => document.getElementById(err.field)?.focus(), 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <PageHeader
        title={t('Setup pricing')}
        description={t('The one-time price a customer sees after typing their address on the home page (“Get Started”).')}
      />
      {errors.form && <Alert tone="error" className="mb-6">{errors.form}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title={t('Equipment and installation')} description={t('Same for every address.')}>
            <div className="grid gap-5 sm:grid-cols-2">
              {money('kit', t('Starlink kit (dish, router, cables)'))}
              {money('installation', t('Professional installation'), t('0 = shown as Free.'))}
            </div>
          </Card>

          <Card title={t('Travel to the customer')} description={t('Depends on where the address is.')}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input id="insideArea" label={t('Main area (English)')} value={form.insideArea} onChange={set('insideArea')} error={errors.insideArea} maxLength={40} hint={t('e.g. Dhaka')} />
              <Input id="insideAreaBn" label={t('Main area (Bangla)')} lang="bn" value={form.insideAreaBn} onChange={set('insideAreaBn')} maxLength={40} hint={t('e.g. ঢাকা')} />
              {money('travelInside', t('Travel inside the main area'), t('Address contains the area name.'))}
              {money('travelOutside', t('Travel outside the main area'), t('Every other address.'))}
            </div>
          </Card>

          <Card title={t('Note under the price')} description={t('Short message shown below the total.')}>
            <div className="space-y-5">
              <Textarea id="note" label={t('English')} rows={2} value={form.note} onChange={set('note')} maxLength={240} />
              <Textarea id="noteBn" label={t('Bangla')} lang="bn" rows={2} value={form.noteBn} onChange={set('noteBn')} maxLength={240} placeholder={form.note} hint={t('Empty = English is shown.')} />
            </div>
          </Card>
        </div>

        <Card title={t('Preview')} description={t('What customers will see.')} className="h-fit lg:sticky lg:top-24">
          <div className="space-y-5">
            {examples.map(({ label, quote }) => (
              <div key={label} className="rounded-lg border border-slate-200 p-4">
                <p className="mb-2 text-sm font-semibold text-slate-900">{label}</p>
                <dl className="space-y-1.5 text-sm">
                  {quote.items.map((i) => (
                    <div key={i.key} className="flex justify-between gap-4">
                      <dt className="text-slate-600">{t(i.label)}</dt>
                      <dd className="font-medium whitespace-nowrap text-slate-900">{i.amount ? formatPrice(i.amount) : t('Free')}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-4 border-t border-slate-200 pt-2">
                    <dt className="font-semibold text-slate-900">{t('Total')}</dt>
                    <dd className="font-bold text-amber-700">{formatPrice(quote.total)}</dd>
                  </div>
                </dl>
              </div>
            ))}
            <p className="text-sm text-slate-500">{t('Each price check is saved as a lead in Requests → Price checks.')}</p>
          </div>
        </Card>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {dirty && <span className="mr-auto text-sm text-slate-500 sm:mr-0">{t('Unsaved changes')}</span>}
        <Button variant="secondary" onClick={() => setForm(initial)} disabled={!dirty}>{t('Discard')}</Button>
        <Button type="submit" loading={saving} disabled={!dirty} icon="check">{t('Save prices')}</Button>
      </div>
    </form>
  );
}
