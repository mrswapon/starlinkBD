'use client';

import { useMemo, useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Textarea } from '@/admin/components/ui/Field';
import { Alert, Card, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { ConfirmDialog } from '@/admin/components/ui/Modal';
import { useUnsavedChanges } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { useSettings, saveSettings, resetContent } from '@/shared/services/contentService';
import { formatDate } from '@/shared/utils/format';

const FIELDS = ['phone', 'email', 'office', 'hours', 'heroTitle', 'heroSubtitle', 'footerCopyright', 'footerNote'];
const pick = (s) => ({ ...Object.fromEntries(FIELDS.map((f) => [f, s[f] ?? ''])), shippingFee: String(s.shippingFee ?? 0), deliveryDays: String(s.deliveryDays ?? 5) });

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
          <Card title="Home page hero" description="The big text at the top of the home page.">
            <div className="space-y-5">
              <Input id="heroTitle" label="Title" required value={form.heroTitle} onChange={set('heroTitle')} error={errors.heroTitle} maxLength={60} />
              <Textarea id="heroSubtitle" label="Subtitle" rows={2} value={form.heroSubtitle} onChange={set('heroSubtitle')} maxLength={140} />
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
