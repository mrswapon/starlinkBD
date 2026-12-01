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

function StoryThumb({ story }) {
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
      <p className="absolute inset-x-0 bottom-0 p-3 text-sm leading-snug font-bold text-white">{story.title || 'Story title'}</p>
    </div>
  );
}

// Story cards on the home page. Each story can have several images (shown as slides).
export default function StoriesManager() {
  const toast = useToast();
  const { stories, ready } = useStories({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const published = stories.filter((s) => s.status === 'published').length;

  return (
    <>
      <PageHeader
        title="Stories"
        description={`Story cards on the home page. Each story can have several photos. ${ready ? `${published} published.` : ''}`}
        actions={<Button icon="plus" onClick={() => setEditing({})}>Add story</Button>}
      />

      {!ready ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-[9/16] rounded-xl" />)}</div>
      ) : stories.length === 0 ? (
        <Card bodyClassName="p-0">
          <EmptyState icon="image" title="No stories yet" description="The Stories section is hidden on the website until you add one." action={<Button icon="plus" onClick={() => setEditing({})}>Add story</Button>} />
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {stories.map((s, i) => (
            <li key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
              <button type="button" onClick={() => setEditing(s)} className="block rounded-lg text-left" aria-label={`Edit story ${s.title}`}>
                <StoryThumb story={s} />
              </button>
              <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                <Badge tone={s.status === 'published' ? 'green' : 'gray'}>{s.status === 'published' ? 'Published' : 'Hidden'}</Badge>
                <MoveButtons label={s.title} first={i === 0} last={i === stories.length - 1} onUp={() => moveStory(s.id, -1)} onDown={() => moveStory(s.id, 1)} />
              </div>
              <p className="mt-1 px-0.5 text-xs text-slate-500">{s.images.length ? `${s.images.length} photo${s.images.length > 1 ? 's' : ''}` : 'No photos yet'}</p>
              <div className="mt-auto flex gap-1 pt-2">
                <Button size="sm" variant="ghost" icon="edit" className="flex-1" onClick={() => setEditing(s)}>Edit</Button>
                <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(s)} aria-label={`Delete story ${s.title}`} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <StoryModal story={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={`Delete “${toDelete?.title}”?`}
        message="It will be removed from the website with all its photos. To hide it for now, edit it and turn off Published."
        confirmLabel="Delete story"
        onConfirm={async () => {
          await deleteStory(toDelete.id);
          toast({ title: 'Story deleted', description: toDelete.title });
        }}
      />
    </>
  );
}

function StoryModal({ story, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: story.title ?? '',
    caption: story.caption ?? '',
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
      toast({ title: story.id ? 'Story updated' : 'Story added', description: form.title.trim() });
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
      title={story.id ? 'Edit story' : 'Add story'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} icon="check">{story.id ? 'Save changes' : 'Add story'}</Button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="space-y-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <MultiImageUploader
          label="Photos"
          images={form.images}
          onChange={set('images')}
          max={MAX_STORY_IMAGES}
          tall
          maxSize={1080}
          coverLabel="1 · Cover"
          onError={(m) => toast({ title: 'Image not added', description: m, tone: 'error' })}
          hint={`Up to ${MAX_STORY_IMAGES} photos, shown one after another when the story is opened. Tall photos (e.g. 1080×1920) look best. The first photo is the cover.`}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Input id="story-title" label="Title" required value={form.title} onChange={set('title')} error={errors.title} maxLength={60} placeholder="e.g. Free installation this month" />
          <Input id="story-link" label="Button link (optional)" value={form.link} onChange={set('link')} error={errors.link} placeholder="/shop or https://…" hint="Adds a “Learn more” button." />
        </div>
        <Textarea id="story-caption" label="Caption" rows={2} value={form.caption} onChange={set('caption')} maxLength={160} hint={`${form.caption.length}/160 · Shown at the bottom of each photo.`} />
        <Toggle label="Published" description={form.status === 'published' ? 'Visible on the website.' : 'Hidden from the website.'} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
      </form>
    </Modal>
  );
}
