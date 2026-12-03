'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Select, Textarea, Field, inputClass } from '@/admin/components/ui/Field';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { Toggle, ListEditor, MoveButtons } from '@/admin/components/ui/Controls';
import { useToast } from '@/admin/components/ui/Toast';
import { usePlans, savePlan, deletePlan, movePlan } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';

const BLANK = { title: '', description: '', price: '', billingPeriod: 'month', ctaType: 'order', features: [], hardwareUpfront: '0', kitMonthly: '0', popular: false, status: 'published' };
const priceText = (p) => (p.price === null ? 'Contact us' : `${formatPrice(p.price)}/${p.billingPeriod === 'year' ? 'yr' : 'mo'}`);

// Internet plans on the home page
export default function PlansManager() {
  const toast = useToast();
  const { plans, ready } = usePlans({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  return (
    <>
      <PageHeader title="Plans" description="Internet plans in the “Choose a plan” section. The order here is the order on the website." actions={<Button icon="plus" onClick={() => setEditing({})}>Add plan</Button>} />

      {!ready ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
      ) : plans.length === 0 ? (
        <Card bodyClassName="p-0">
          <EmptyState icon="layers" title="No plans yet" description="The plans section is hidden on the website until you add one." action={<Button icon="plus" onClick={() => setEditing({})}>Add plan</Button>} />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p, i) => (
            <li key={p.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-slate-900">{p.title}</p>
                  <p className="text-xl font-bold text-slate-900">{priceText(p)}</p>
                </div>
                <MoveButtons label={p.title} first={i === 0} last={i === plans.length - 1} onUp={() => movePlan(p.id, -1)} onDown={() => movePlan(p.id, 1)} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={p.status === 'published' ? 'green' : 'gray'}>{p.status === 'published' ? 'Published' : 'Hidden'}</Badge>
                {p.popular && <Badge tone="amber">Most popular</Badge>}
                <Badge tone="blue">{p.ctaType === 'quote' ? 'Get a quote' : 'Order'} button</Badge>
              </div>
              {p.description && <p className="mt-3 text-sm text-slate-600">{p.description}</p>}
              {p.features.length > 0 && <p className="mt-2 text-sm text-slate-500">{p.features.length} feature{p.features.length > 1 ? 's' : ''}</p>}
              <div className="mt-auto flex gap-2 pt-4">
                <Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing(p)}>Edit</Button>
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(p)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <PlanModal plan={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={`Delete the “${toDelete?.title}” plan?`}
        message="It will be removed from the website. To hide it for now, edit it and turn off Published."
        confirmLabel="Delete plan"
        onConfirm={async () => {
          await deletePlan(toDelete.id);
          toast({ title: 'Plan deleted', description: toDelete.title });
        }}
      />
    </>
  );
}

function PlanModal({ plan, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState(plan.id ? { ...BLANK, ...plan, price: plan.price === null ? '' : String(plan.price), hardwareUpfront: String(plan.hardwareUpfront ?? 0), kitMonthly: String(plan.kitMonthly ?? 0) } : BLANK);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (v) => {
    setForm((f) => ({ ...f, [key]: v?.target ? v.target.value : v }));
    setErrors({});
  };

  async function save(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      const price = form.price.replace(/[,\s]/g, '');
      if (price && !/^\d+$/.test(price)) {
        setErrors({ price: 'Prices are in whole taka — remove the decimals (e.g. 4500).' });
        setSaving(false);
        return;
      }
      const plain = (x) => String(x ?? '').replace(/[,\s]/g, '');
      await savePlan({ ...form, price, hardwareUpfront: plain(form.hardwareUpfront), kitMonthly: plain(form.kitMonthly), id: plan.id });
      toast({ title: plan.id ? 'Plan updated' : 'Plan added', description: form.title.trim() });
      onClose();
    } catch (err) {
      setErrors(err.field ? { [err.field]: err.message } : { form: err.message });
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={plan.id ? `Edit “${plan.title}”` : 'Add plan'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} icon="check">{plan.id ? 'Save changes' : 'Add plan'}</Button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="grid gap-5 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-5">
          {errors.form && <Alert tone="error">{errors.form}</Alert>}
          <Input id="plan-title" label="Plan name" required value={form.title} onChange={set('title')} error={errors.title} maxLength={40} placeholder="e.g. Home" />
          <Textarea id="plan-desc" label="Short description" rows={2} value={form.description} onChange={set('description')} maxLength={140} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="plan-price" label="Price (৳)" error={errors.price} hint="Leave empty to show “Contact us”.">
              <input id="plan-price" inputMode="numeric" value={form.price} onChange={(e) => set('price')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.price)} placeholder="Contact us" />
            </Field>
            <Select id="plan-period" label="Billed per" value={form.billingPeriod} onChange={set('billingPeriod')} options={[{ value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="plan-hw" label="Upfront hardware cost (৳)" error={errors.hardwareUpfront} hint="One-time, due at checkout. 0 for rental.">
              <input id="plan-hw" inputMode="numeric" value={form.hardwareUpfront} onChange={(e) => set('hardwareUpfront')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.hardwareUpfront)} />
            </Field>
            <Field id="plan-kit" label="Monthly kit fee (৳)" error={errors.kitMonthly} hint="Hardware rental per month. 0 if none.">
              <input id="plan-kit" inputMode="numeric" value={form.kitMonthly} onChange={(e) => set('kitMonthly')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.kitMonthly)} />
            </Field>
          </div>
          <Select id="plan-cta" label="Button" value={form.ctaType} onChange={set('ctaType')} options={[{ value: 'order', label: 'Order' }, { value: 'quote', label: 'Get a quote' }]} hint="Both open the support form for now. Ordering plans online comes with checkout (Phase 5)." />
          <ListEditor id="plan-features" label="Features (optional)" items={form.features} onChange={set('features')} placeholder="e.g. Unlimited data" max={8} />
          <Toggle label="Most popular" description="Highlights this plan with a badge." checked={form.popular} onChange={set('popular')} />
          <Toggle label="Published" description={form.status === 'published' ? 'Visible on the website.' : 'Hidden from the website.'} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
        </div>

        {/* Live preview in website colors */}
        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Preview</p>
          <div className="relative rounded-xl border border-line bg-card p-5 text-ink">
            {form.popular && <span className="absolute -top-3 right-4 rounded-full bg-acc px-2.5 py-0.5 text-[11px] font-bold text-accink">Most popular</span>}
            <p className="text-lg font-bold">{form.title || 'Plan name'}</p>
            <p className="text-sm text-mute">{form.description || 'Short description'}</p>
            <p className="mt-2 text-2xl font-bold">{priceText({ price: form.price === '' ? null : Number(form.price.replace(/[,\s]/g, '')) || 0, billingPeriod: form.billingPeriod })}</p>
            {form.features.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">{form.features.map((f) => <li key={f}><span className="text-acc">✓</span> {f}</li>)}</ul>
            )}
            <span className="mt-4 inline-block rounded-lg bg-acc px-4 py-2 text-sm font-semibold text-accink">{form.ctaType === 'quote' ? 'Get a quote' : 'Order'}</span>
          </div>
        </div>
      </form>
    </Modal>
  );
}
