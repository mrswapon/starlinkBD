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

const FIELDS = [
  'phone', 'email', 'office', 'hours', 'heroTitle', 'heroSubtitle', 'setupPrompt', 'anywhereTitle', 'anywhereText',
  'plansTitle', 'plansLead', 'storiesTitle', 'storiesLead', 'contactTitle', 'contactLead', 'shopTitle', 'shopLead',
  'orderInfo', 'orderImportant', 'orderArea', 'footerCopyright', 'footerNote',
];
const pick = (s) => ({ ...Object.fromEntries(FIELDS.map((f) => [f, s[f] ?? ''])), shippingFee: String(s.shippingFee ?? 0), deliveryDays: String(s.deliveryDays ?? 5), faqs: (s.faqs ?? []).map((f) => ({ q: f.q, a: f.a })) });

export default function SettingsForm() {
  const { settings, ready } = useSettings();
  if (!ready) return <Skeleton className="h-96 rounded-xl" />;
  return <Editor key={settings.updatedAt} settings={settings} />;
}

function Editor({ settings }) {
  const toast = useToast();
  const initial = useMemo(() => pick(settings), [settings]);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedChanges(dirty && !saving);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors({});
  };

  const setFaqs = (faqs) => {
    setForm((f) => ({ ...f, faqs }));
    setErrors({});
  };
  const setFaq = (i, key, value) => setFaqs(form.faqs.map((f, j) => (j === i ? { ...f, [key]: value } : f)));
  const moveFaq = (i, dir) => {
    const next = [...form.faqs];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setFaqs(next);
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      toast({ title: 'Settings saved', description: 'The website is updated.' });
    } catch (err) {
      setErrors(err.field ? { [err.field]: err.message } : { form: err.message });
      if (err.field) document.getElementById(err.field)?.focus();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <PageHeader title="Site settings" description={`Contact details and texts used across the website. Last saved ${formatDate(settings.updatedAt, true)}.`} />
      {errors.form && <Alert tone="error" className="mb-6">{errors.form}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Contact details" description="Shown in the Support section.">
          <div className="space-y-5">
            <Input id="phone" label="Phone / WhatsApp" value={form.phone} onChange={set('phone')} placeholder="+880 1712 345678" />
            <Input id="email" label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
            <Input id="office" label="Office address" value={form.office} onChange={set('office')} />
            <Input id="hours" label="Support hours" value={form.hours} onChange={set('hours')} placeholder="Sat – Thu, 9:00 am – 8:00 pm" />
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Home page — top card" description="The big card at the top of the home page (Start button).">
            <div className="space-y-5">
              <Input id="heroTitle" label="Title" required value={form.heroTitle} onChange={set('heroTitle')} error={errors.heroTitle} maxLength={60} />
              <Textarea id="heroSubtitle" label="Subtitle" rows={2} value={form.heroSubtitle} onChange={set('heroSubtitle')} maxLength={140} />
              <Input id="setupPrompt" label="Line above the Start button" value={form.setupPrompt} onChange={set('setupPrompt')} maxLength={80} placeholder="TO OFFICIALLY SET UP STARLINK THROUGH US," />
            </div>
          </Card>
          <Card title="Home page — second card" description="The smaller card below it (Select button → Order Mobile).">
            <div className="space-y-5">
              <Input id="anywhereTitle" label="Title" required value={form.anywhereTitle} onChange={set('anywhereTitle')} error={errors.anywhereTitle} maxLength={40} />
              <Textarea id="anywhereText" label="Text" rows={2} value={form.anywhereText} onChange={set('anywhereText')} maxLength={140} />
            </div>
          </Card>
          <Card title="Orders" description="Used on the order and checkout pages.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input id="shippingFee" label="Shipping & handling (৳)" inputMode="numeric" value={form.shippingFee} onChange={set('shippingFee')} error={errors.shippingFee} hint="Added to every order. 0 = free." />
              <Input id="deliveryDays" label="Delivery time (days)" inputMode="numeric" value={form.deliveryDays} onChange={set('deliveryDays')} error={errors.deliveryDays} hint="Shown as “Delivery in N days.”" />
            </div>
          </Card>
          <Card title="Footer">
            <div className="space-y-5">
              <Input id="footerCopyright" label="Copyright line" value={form.footerCopyright} onChange={set('footerCopyright')} />
              <Textarea id="footerNote" label="Legal note" rows={2} value={form.footerNote} onChange={set('footerNote')} hint="Add your authorization / reseller statement here before launch." />
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Home page sections" description="Headings of the sections below the top cards.">
          <div className="space-y-6">
            {[
              ['plans', 'Plans section'],
              ['stories', 'Stories section'],
              ['contact', 'Support section'],
            ].map(([key, label]) => (
              <fieldset key={key} className="space-y-3">
                <legend className="mb-1 text-sm font-semibold text-slate-900">{label}</legend>
                <Input id={`${key}Title`} label="Title" required value={form[`${key}Title`]} onChange={set(`${key}Title`)} error={errors[`${key}Title`]} maxLength={60} />
                <Textarea id={`${key}Lead`} label="Subtitle" rows={2} value={form[`${key}Lead`]} onChange={set(`${key}Lead`)} maxLength={160} />
              </fieldset>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Shop page" description="Heading at the top of the shop.">
            <div className="space-y-3">
              <Input id="shopTitle" label="Title" required value={form.shopTitle} onChange={set('shopTitle')} error={errors.shopTitle} maxLength={60} />
              <Textarea id="shopLead" label="Subtitle" rows={2} value={form.shopLead} onChange={set('shopLead')} maxLength={160} />
            </div>
          </Card>
          <Card title="Order page" description="Notes on the “Order Residential / Mobile” page. A blank line starts a new paragraph; {days} inserts the delivery time.">
            <div className="space-y-4">
              <Textarea id="orderInfo" label="Information" rows={5} value={form.orderInfo} onChange={set('orderInfo')} maxLength={1200} />
              <Textarea id="orderImportant" label="Important notes (shown in bold)" rows={5} value={form.orderImportant} onChange={set('orderImportant')} maxLength={1200} hint="ID, name matching and phone number rules." />
              <Input id="orderArea" label="Service area" value={form.orderArea} onChange={set('orderArea')} maxLength={80} hint="Shown under “Fast, reliable internet available at:”" />
            </div>
          </Card>
        </div>
      </div>

      <Card title="FAQ" description="Shown on the order and checkout pages. Type {days} to insert the delivery time." className="mt-6">
        {errors.faqs && <Alert tone="error" className="mb-4">{errors.faqs}</Alert>}
        <ol className="space-y-4">
          {form.faqs.map((f, i) => (
            <li key={i} className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-700">Question {i + 1}</span>
                <span className="flex gap-1">
                  <MoveButtons label={`question ${i + 1}`} first={i === 0} last={i === form.faqs.length - 1} onUp={() => moveFaq(i, -1)} onDown={() => moveFaq(i, 1)} />
                  <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setFaqs(form.faqs.filter((_, j) => j !== i))} aria-label={`Remove question ${i + 1}`} />
                </span>
              </div>
              <div className="space-y-3">
                <Input id={`faq-q-${i}`} label="Question" value={f.q} onChange={(e) => setFaq(i, 'q', e.target.value)} maxLength={120} />
                <Textarea id={`faq-a-${i}`} label="Answer" rows={2} value={f.a} onChange={(e) => setFaq(i, 'a', e.target.value)} maxLength={500} />
              </div>
            </li>
          ))}
        </ol>
        <Button variant="secondary" icon="plus" className="mt-4" disabled={form.faqs.length >= 8} onClick={() => setFaqs([...form.faqs, { q: '', a: '' }])}>
          Add question
        </Button>
      </Card>

      <Card title="Demo data" className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">Until the backend is connected, content is saved in this browser only. Reset puts back the original products, plans, stories and settings.</p>
          <Button variant="secondary" icon="trash" className="text-red-600" onClick={() => setConfirmReset(true)}>Reset demo content</Button>
        </div>
      </Card>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {dirty && <span className="mr-auto text-sm text-slate-500 sm:mr-0">Unsaved changes</span>}
        <Button variant="secondary" onClick={() => setForm(initial)} disabled={!dirty}>Discard</Button>
        <Button type="submit" loading={saving} disabled={!dirty} icon="check">Save settings</Button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all demo content?"
        message="All products, categories, plans, stories and settings go back to the starting content. Your changes and uploaded images are removed."
        confirmLabel="Reset content"
        onConfirm={async () => {
          await resetContent();
          toast({ title: 'Demo content reset' });
        }}
      />
    </form>
  );
}
