'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Select, Textarea, Field, inputClass } from '@/admin/components/ui/Field';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { Toggle, ListEditor, MoveButtons } from '@/admin/components/ui/Controls';
import { MultiImageUploader } from '@/admin/components/ui/ImageUploader';
import { useToast } from '@/admin/components/ui/Toast';
import { usePlans, savePlan, deletePlan, movePlan, MAX_PLAN_IMAGES } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';
import LangTabs from './LangTabs';

const BLANK = { title: '', description: '', titleBn: '', descriptionBn: '', featuresBn: [], price: '', billingPeriod: 'month', ctaType: 'order', features: [], hardwareUpfront: '0', kitMonthly: '0', images: [], popular: false, status: 'published' };
const priceText = (p, t) => (p.price === null ? t('Contact us') : `${formatPrice(p.price)}/${p.billingPeriod === 'year' ? t('yr') : t('mo')}`);

// Internet plans on the home page
export default function PlansManager() {
  const toast = useToast();
  const t = useT();
  const { plans, ready } = usePlans({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  return (
    <>
      <PageHeader title={t('Plans')} description={t('Internet plans in the “Choose a plan” section. The order here is the order on the website.')} actions={<Button icon="plus" onClick={() => setEditing({})}>{t('Add plan')}</Button>} />

      {!ready ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
      ) : plans.length === 0 ? (
        <Card bodyClassName="p-0">
          <EmptyState icon="layers" title={t('No plans yet')} description={t('The plans section is hidden on the website until you add one.')} action={<Button icon="plus" onClick={() => setEditing({})}>{t('Add plan')}</Button>} />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p, i) => (
            <li key={p.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-slate-900">
                    {p.title}
                    {p.titleBn && <span lang="bn" className="ml-2 font-bn text-base font-normal text-slate-500">{p.titleBn}</span>}
                  </p>
                  <p className="text-xl font-bold text-slate-900">{priceText(p, t)}</p>
                </div>
                <MoveButtons label={p.title} first={i === 0} last={i === plans.length - 1} onUp={() => movePlan(p.id, -1)} onDown={() => movePlan(p.id, 1)} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={p.status === 'published' ? 'green' : 'gray'}>{p.status === 'published' ? t('Published') : t('Hidden')}</Badge>
                {p.popular && <Badge tone="amber">{t('Most popular')}</Badge>}
                <Badge tone="blue">{p.ctaType === 'quote' ? t('“Get a quote” button') : t('“Order” button')}</Badge>
              </div>
              {p.description && <p className="mt-3 text-sm text-slate-600">{p.description}</p>}
              {p.features.length > 0 && <p className="mt-2 text-sm text-slate-500">{p.features.length > 1 ? t('{count} features', { count: p.features.length }) : t('1 feature')}</p>}
              <div className="mt-auto flex gap-2 pt-4">
                <Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing(p)}>{t('Edit')}</Button>
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(p)}>{t('Delete')}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <PlanModal plan={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t('Delete the “{name}” plan?', { name: toDelete?.title })}
        message={t('It will be removed from the website. To hide it for now, edit it and turn off Published.')}
        confirmLabel={t('Delete plan')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await deletePlan(toDelete.id);
          toast({ title: t('Plan deleted'), description: toDelete.title });
        }}
      />
    </>
  );
}

function PlanModal({ plan, onClose }) {
  const toast = useToast();
  const t = useT();
  const [textLang, setTextLang] = useState('en');
  const [form, setForm] = useState(plan.id ? { ...BLANK, ...plan, titleBn: plan.titleBn ?? '', descriptionBn: plan.descriptionBn ?? '', featuresBn: plan.featuresBn ?? [], price: plan.price === null ? '' : String(plan.price), hardwareUpfront: String(plan.hardwareUpfront ?? 0), kitMonthly: String(plan.kitMonthly ?? 0), images: (plan.images ?? []).slice(0, 1) } : BLANK);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (v) => {
    setForm((f) => ({ ...f, [key]: v?.target ? v.target.value : v }));
    setErrors({});
  };

  const bnView = textLang === 'bn';
  const previewFeatures = bnView && form.featuresBn.length ? form.featuresBn : form.features;

  async function save(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      const price = form.price.replace(/[,\s]/g, '');
      if (price && !/^\d+$/.test(price)) {
        setErrors({ price: t('Prices are in whole taka — remove the decimals (e.g. 4500).') });
        setSaving(false);
        return;
      }
      const plain = (x) => String(x ?? '').replace(/[,\s]/g, '');
      await savePlan({ ...form, price, hardwareUpfront: plain(form.hardwareUpfront), kitMonthly: plain(form.kitMonthly), id: plan.id });
      toast({ title: plan.id ? t('Plan updated') : t('Plan added'), description: form.title.trim() });
      onClose();
    } catch (err) {
      setErrors(err.field ? { [err.field]: t(err.message) } : { form: t(err.message) });
      if (err.field === 'title') setTextLang('en');
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={plan.id ? t('Edit “{name}”', { name: plan.title }) : t('Add plan')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button onClick={save} loading={saving} icon="check">{plan.id ? t('Save changes') : t('Add plan')}</Button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="grid gap-5 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-5">
          {errors.form && <Alert tone="error">{errors.form}</Alert>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">{t('Name & description')}</p>
            <LangTabs value={textLang} onChange={setTextLang} bnFilled={!!form.titleBn.trim()} />
          </div>
          {textLang === 'en' ? (
            <>
              <Input id="plan-title" label={t('Plan name')} required value={form.title} onChange={set('title')} error={errors.title} maxLength={40} placeholder={t('e.g. Home')} />
              <Textarea id="plan-desc" label={t('Short description')} rows={2} value={form.description} onChange={set('description')} maxLength={140} />
              <ListEditor id="plan-features" label={t('Features (optional)')} items={form.features} onChange={set('features')} placeholder={t('e.g. Unlimited data')} max={8} />
            </>
          ) : (
            <div lang="bn" className="space-y-5">
              <Input id="plan-title-bn" label={t('Plan name in Bangla')} value={form.titleBn} onChange={set('titleBn')} maxLength={40} placeholder={form.title} hint={t('Optional. Empty = English is shown.')} />
              <Textarea id="plan-desc-bn" label={t('Short description in Bangla')} rows={2} value={form.descriptionBn} onChange={set('descriptionBn')} maxLength={140} placeholder={form.description} />
              <ListEditor id="plan-features-bn" label={t('Features in Bangla (optional)')} items={form.featuresBn} onChange={set('featuresBn')} placeholder={form.features[0] || t('e.g. Unlimited data')} max={8} hint={t('Empty = the English features are shown. Press Enter to add.')} />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="plan-price" label={t('Price (৳)')} error={errors.price} hint={t('Leave empty to show “Contact us”.')}>
              <input id="plan-price" inputMode="numeric" value={form.price} onChange={(e) => set('price')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.price)} placeholder={t('Contact us')} />
            </Field>
            <Select id="plan-period" label={t('Billed per')} value={form.billingPeriod} onChange={set('billingPeriod')} options={[{ value: 'month', label: t('Month') }, { value: 'year', label: t('Year') }]} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="plan-hw" label={t('Upfront hardware cost (৳)')} error={errors.hardwareUpfront} hint={t('One-time, due at checkout. 0 for rental.')}>
              <input id="plan-hw" inputMode="numeric" value={form.hardwareUpfront} onChange={(e) => set('hardwareUpfront')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.hardwareUpfront)} />
            </Field>
            <Field id="plan-kit" label={t('Monthly kit fee (৳)')} error={errors.kitMonthly} hint={t('Hardware rental per month. 0 if none.')}>
              <input id="plan-kit" inputMode="numeric" value={form.kitMonthly} onChange={(e) => set('kitMonthly')(e.target.value.replace(/[^\d,.\s]/g, ''))} className={inputClass(errors.kitMonthly)} />
            </Field>
          </div>
          <Select id="plan-cta" label={t('Button')} value={form.ctaType} onChange={set('ctaType')} options={[{ value: 'order', label: t('Order') }, { value: 'quote', label: t('Get a quote') }]} hint={t('“Order” opens the order page. “Get a quote” opens the support form.')} />
          <MultiImageUploader
            folder="plans"
            label={t('Photo')}
            images={form.images}
            onChange={set('images')}
            max={MAX_PLAN_IMAGES}
            multiple={false}
            maxSize={1000}
            coverLabel={t('Photo')}
            onError={(m) => toast({ title: t('Image not added'), description: t(m), tone: 'error' })}
            hint={t('One photo, shown on the right side of the plan card. A square photo looks best. JPG, PNG or WebP.')}
          />
          <Toggle label={t('Most popular')} description={t('Highlights this plan with a badge.')} checked={form.popular} onChange={set('popular')} />
          <Toggle label={t('Published')} description={form.status === 'published' ? t('Visible on the website.') : t('Hidden from the website.')} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
        </div>

        {/* Live preview in website colors */}
        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">{t('Preview')}{textLang === 'bn' && <span className="ml-1 font-bn">(বাংলা)</span>}</p>
          <div className="relative rounded-xl border border-line bg-card p-5 text-ink">
            {form.popular && <span className="absolute -top-3 right-4 rounded-full bg-acc px-2.5 py-0.5 text-[11px] font-bold text-accink">{t('Most popular')}</span>}
            {form.images[0] && (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview (may be a data URL)
              <img src={form.images[0].url} alt="" className="float-right mb-2 ml-3 h-20 w-20 rounded-lg object-cover" />
            )}
            <p className="text-lg font-bold">{(bnView && form.titleBn) || form.title || t('Plan name')}</p>
            <p className="text-sm text-mute">{(bnView && form.descriptionBn) || form.description || t('Short description')}</p>
            <p className="mt-2 text-2xl font-bold">{priceText({ price: form.price === '' ? null : Number(form.price.replace(/[,\s]/g, '')) || 0, billingPeriod: form.billingPeriod }, t)}</p>
            {previewFeatures.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">{previewFeatures.map((f) => <li key={f}><span className="text-acc">✓</span> {f}</li>)}</ul>
            )}
            <span className="mt-4 inline-block rounded-lg bg-acc px-4 py-2 text-sm font-semibold text-accink">{form.ctaType === 'quote' ? t('Get a quote') : t('Order')}</span>
          </div>
        </div>
      </form>
    </Modal>
  );
}
