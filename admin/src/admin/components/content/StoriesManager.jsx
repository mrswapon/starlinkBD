'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import Icon from '@/admin/components/ui/Icon';
import { Input, Textarea } from '@/admin/components/ui/Field';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { Toggle, MoveButtons } from '@/admin/components/ui/Controls';
import { MultiImageUploader } from '@/admin/components/ui/ImageUploader';
import { useToast } from '@/admin/components/ui/Toast';
import { useStories, saveStory, deleteStory, moveStory, MAX_STORY_IMAGES } from '@/shared/services/contentService';
import { useT } from '@/shared/i18n/createI18n';
import LangTabs from './LangTabs';

function StoryThumb({ story }) {
  const t = useT();
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-lg" style={{ background: story.cover ? undefined : story.bg }}>
      {story.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview (may be a data URL)
        <img src={story.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
      {story.images.length > 1 && (
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white">
          <Icon name="image" size={12} /> {story.images.length}
        </span>
      )}
      <p className="absolute inset-x-0 bottom-0 p-3 text-sm leading-snug font-bold text-white">{story.title || t('Story title')}</p>
    </div>
  );
}

// Story cards on the home page. Each story can have several images (shown as slides).
export default function StoriesManager() {
  const toast = useToast();
  const t = useT();
  const { stories, ready } = useStories({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const published = stories.filter((s) => s.status === 'published').length;

  return (
    <>
      <PageHeader
        title={t('Stories')}
        description={`${t('Story cards on the home page. Each story can have several photos.')} ${ready ? t('{count} published.', { count: String(published) }) : ''}`}
        actions={<Button icon="plus" onClick={() => setEditing({})}>{t('Add story')}</Button>}
      />

      {!ready ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-[9/16] rounded-xl" />)}</div>
      ) : stories.length === 0 ? (
        <Card bodyClassName="p-0">
          <EmptyState icon="image" title={t('No stories yet')} description={t('The Stories section is hidden on the website until you add one.')} action={<Button icon="plus" onClick={() => setEditing({})}>{t('Add story')}</Button>} />
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {stories.map((s, i) => (
            <li key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
              <button type="button" onClick={() => setEditing(s)} className="block rounded-lg text-left" aria-label={t('Edit story {name}', { name: s.title })}>
                <StoryThumb story={s} />
              </button>
              <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                <Badge tone={s.status === 'published' ? 'green' : 'gray'}>{s.status === 'published' ? t('Published') : t('Hidden')}</Badge>
                <MoveButtons label={s.title} first={i === 0} last={i === stories.length - 1} onUp={() => moveStory(s.id, -1)} onDown={() => moveStory(s.id, 1)} />
              </div>
              <p className="mt-1 px-0.5 text-xs text-slate-500">{s.images.length ? (s.images.length > 1 ? t('{count} photos', { count: s.images.length }) : t('1 photo')) : t('No photos yet')}</p>
              <div className="mt-auto flex gap-1 pt-2">
                <Button size="sm" variant="ghost" icon="edit" className="flex-1" onClick={() => setEditing(s)}>{t('Edit')}</Button>
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(s)} aria-label={t('Delete story {name}', { name: s.title })} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <StoryModal story={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t('Delete “{name}”?', { name: toDelete?.title })}
        message={t('It will be removed from the website with all its photos. To hide it for now, edit it and turn off Published.')}
        confirmLabel={t('Delete story')}
        cancelLabel={t('Cancel')}
        onConfirm={async () => {
          await deleteStory(toDelete.id);
          toast({ title: t('Story deleted'), description: toDelete.title });
        }}
      />
    </>
  );
}

function StoryModal({ story, onClose }) {
  const toast = useToast();
  const t = useT();
  const [textLang, setTextLang] = useState('en');
  const [form, setForm] = useState({
    title: story.title ?? '',
    caption: story.caption ?? '',
    titleBn: story.titleBn ?? '',
    captionBn: story.captionBn ?? '',
    link: story.link ?? '',
    images: story.images ?? [],
    status: story.status ?? 'published',
  });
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
      await saveStory({ ...form, id: story.id });
      toast({ title: story.id ? t('Story updated') : t('Story added'), description: form.title.trim() });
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
      title={story.id ? t('Edit story') : t('Add story')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button onClick={save} loading={saving} icon="check">{story.id ? t('Save changes') : t('Add story')}</Button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="space-y-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <MultiImageUploader
          folder="stories"
          label={t('Photos')}
          images={form.images}
          onChange={set('images')}
          max={MAX_STORY_IMAGES}
          tall
          maxSize={1080}
          coverLabel={t('1 · Cover')}
          onError={(m) => toast({ title: t('Image not added'), description: t(m), tone: 'error' })}
          hint={t('Up to {max} photos, shown one after another when the story is opened. Tall photos (e.g. 1080×1920) look best. The first photo is the cover.', { max: MAX_STORY_IMAGES })}
        />
        <Input id="story-link" label={t('Button link (optional)')} value={form.link} onChange={set('link')} error={errors.link} placeholder={t('/shop or https://…')} hint={t('Adds a “Learn more” button.')} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">{t('Title & caption')}</p>
          <LangTabs value={textLang} onChange={setTextLang} bnFilled={!!form.titleBn.trim()} />
        </div>
        {textLang === 'en' ? (
          <>
            <Input id="story-title" label={t('Title')} required value={form.title} onChange={set('title')} error={errors.title} maxLength={60} placeholder={t('e.g. Free installation this month')} />
            <Textarea id="story-caption" label={t('Caption')} rows={2} value={form.caption} onChange={set('caption')} maxLength={160} hint={t('{count}/160 · Shown at the bottom of each photo.', { count: String(form.caption.length) })} />
          </>
        ) : (
          <div lang="bn" className="space-y-5">
            <Input id="story-title-bn" label={t('Title in Bangla')} value={form.titleBn} onChange={set('titleBn')} maxLength={60} placeholder={form.title} hint={t('Optional. Empty = English is shown.')} />
            <Textarea id="story-caption-bn" label={t('Caption in Bangla')} rows={2} value={form.captionBn} onChange={set('captionBn')} maxLength={160} placeholder={form.caption} hint={t('{count}/160 · Empty = English is shown.', { count: String(form.captionBn.length) })} />
          </div>
        )}
        <Toggle label={t('Published')} description={form.status === 'published' ? t('Visible on the website.') : t('Hidden from the website.')} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
      </form>
    </Modal>
  );
}
