'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Textarea } from '@/admin/components/ui/Field';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { Toggle, MoveButtons } from '@/admin/components/ui/Controls';
import { MultiImageUploader } from '@/admin/components/ui/ImageUploader';
import { useToast } from '@/admin/components/ui/Toast';
import { useServices, saveService, deleteService, moveService, MAX_SERVICE_IMAGES } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';
import LangTabs from './LangTabs';

function ServiceThumb({ service }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
      {service.cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview (may be a data URL)
        <img src={service.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
      )}
    </div>
  );
}

// Services sold on the website home page (above Stories): name, price, one photo. Customers can order them.
export default function ServicesManager() {
  const toast = useToast();
  const t = useT();
  const { services, ready } = useServices({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const published = services.filter((s) => s.status === 'published').length;

  return (
    <>
      <PageHeader
        title={t('Services')}
        description={`${t('Services customers can order on the home page, e.g. Instant Starlink Setup.')} ${ready ? t('{count} published.', { count: String(published) }) : ''}`}
        actions={<Button icon="plus" onClick={() => setEditing({})}>{t('Add service')}</Button>}
      />

      {!ready ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-64 rounded-xl" />)}</div>
      ) : services.length === 0 ? (
        <Card bodyClassName="p-0">
          <EmptyState icon="box" title={t('No services yet')} description={t('The Services section is hidden on the website until you add one.')} action={<Button icon="plus" onClick={() => setEditing({})}>{t('Add service')}</Button>} />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <li key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
              <button type="button" onClick={() => setEditing(s)} className="block rounded-lg text-left" aria-label={t('Edit service {name}', { name: s.name })}>
                <ServiceThumb service={s} />
              </button>
              <div className="mt-2.5 px-0.5">
                <p className="font-semibold text-slate-900">{s.name}</p>
                <p className="text-sm text-slate-600">{formatPrice(s.price)}</p>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                <Badge tone={s.status === 'published' ? 'green' : 'gray'}>{s.status === 'published' ? t('Published') : t('Hidden')}</Badge>
                <MoveButtons label={s.name} first={i === 0} last={i === services.length - 1} onUp={() => moveService(s.id, -1)} onDown={() => moveService(s.id, 1)} />
              </div>
              <div className="mt-auto flex gap-1 pt-2">
                <Button size="sm" variant="ghost" icon="edit" className="flex-1" onClick={() => setEditing(s)}>{t('Edit')}</Button>
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(s)} aria-label={t('Delete service {name}', { name: s.name })} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <ServiceModal service={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t('Delete “{name}”?', { name: toDelete?.name })}
        message={t('It will be removed from the website. To hide it for now, edit it and turn off Published.')}
        confirmLabel={t('Delete service')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await deleteService(toDelete.id);
          toast({ title: t('Service deleted'), description: toDelete.name });
        }}
      />
    </>
  );
}

function ServiceModal({ service, onClose }) {
  const toast = useToast();
  const t = useT();
  const [textLang, setTextLang] = useState('en');
  const [form, setForm] = useState({
    name: service.name ?? '',
    nameBn: service.nameBn ?? '',
    description: (service.description ?? '').slice(0, 100),
    descriptionBn: (service.descriptionBn ?? '').slice(0, 100),
    price: service.price !== undefined ? String(service.price) : '',
    images: (service.images ?? []).slice(0, 1), // one photo per service
    status: service.status ?? 'published',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (v) => {
    setForm((f) => ({ ...f, [key]: v?.target ? v.target.value : v }));
    setErrors({});
  };

  async function save(e) {
    e?.preventDefault();
    const price = form.price.replace(/[,\s]/g, '');
    if (!form.name.trim()) {
      setTextLang('en');
      return setErrors({ name: t('Enter a service name.') });
    }
    if (!/^\d+$/.test(price)) return setErrors({ price: t('Enter a price in whole taka, e.g. 5000.') });
    setSaving(true);
    try {
      await saveService({ ...form, price, id: service.id });
      toast({ title: service.id ? t('Service updated') : t('Service added'), description: form.name.trim() });
      onClose();
    } catch (err) {
      setErrors(err.field ? { [err.field]: t(err.message) } : { form: t(err.message) });
      if (err.field === 'name') setTextLang('en');
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={service.id ? t('Edit service') : t('Add service')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button onClick={save} loading={saving} icon="check">{service.id ? t('Save changes') : t('Add service')}</Button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="space-y-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <MultiImageUploader
          folder="services"
          label={t('Photo')}
          images={form.images}
          onChange={set('images')}
          max={MAX_SERVICE_IMAGES}
          multiple={false}
          maxSize={1400}
          coverLabel={t('Photo')}
          onError={(m) => toast({ title: t('Image not added'), description: t(m), tone: 'error' })}
          hint={t('One photo (landscape works best). JPG, PNG or WebP.')}
        />
        <Input id="service-price" label={t('Price (৳)')} required inputMode="numeric" value={form.price} onChange={set('price')} error={errors.price} placeholder="5000" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">{t('Name & description')}</p>
          <LangTabs value={textLang} onChange={setTextLang} bnFilled={!!form.nameBn.trim()} />
        </div>
        {textLang === 'en' ? (
          <>
            <Input id="service-name" label={t('Service name')} required value={form.name} onChange={set('name')} error={errors.name} maxLength={80} placeholder={t('e.g. Instant Starlink Setup')} />
            <Textarea id="service-description" label={t('Short description (optional)')} rows={2} value={form.description} onChange={set('description')} maxLength={100} hint={t('{count}/100 · Shown on the card.', { count: String(form.description.length) })} />
          </>
        ) : (
          <div lang="bn" className="space-y-5">
            <Input id="service-name-bn" label={t('Service name in Bangla')} value={form.nameBn} onChange={set('nameBn')} maxLength={80} placeholder={form.name} hint={t('Optional. Empty = English is shown.')} />
            <Textarea id="service-description-bn" label={t('Description in Bangla')} rows={2} value={form.descriptionBn} onChange={set('descriptionBn')} maxLength={100} placeholder={form.description} hint={t('{count}/100 · Empty = English is shown.', { count: String(form.descriptionBn.length) })} />
          </div>
        )}
        <Toggle label={t('Published')} description={form.status === 'published' ? t('Visible on the website.') : t('Hidden from the website.')} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
      </form>
    </Modal>
  );
}
