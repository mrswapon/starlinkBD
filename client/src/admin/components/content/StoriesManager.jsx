'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { Input, Textarea, Field, inputClass } from '@/admin/components/ui/Field';
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from '@/admin/components/ui/Display';
import { Modal, ConfirmDialog } from '@/admin/components/ui/Modal';
import { Toggle, MoveButtons } from '@/admin/components/ui/Controls';
import { SingleImageUploader } from '@/admin/components/ui/ImageUploader';
import { useToast } from '@/admin/components/ui/Toast';
import { useStories, saveStory, deleteStory, moveStory, storyState } from '@/shared/services/contentService';
import { STORY_GRADIENTS } from '@/shared/data/seed';
import { formatDate } from '@/shared/utils/format';

const STATE = {
  live: ['green', 'Live'],
  scheduled: ['blue', 'Scheduled'],
  expired: ['gray', 'Expired'],
  hidden: ['gray', 'Hidden'],
};

// ISO -> value for <input type="datetime-local"> (local time)
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function StoryThumb({ story }) {
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-lg" style={{ background: story.image ? undefined : story.bg }}>
      {story.image && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview (may be a data URL)
        <img src={story.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
      {story.tag && <span className="absolute top-2 left-2 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white">{story.tag}</span>}
      <p className="absolute inset-x-0 bottom-0 p-3 text-sm leading-snug font-bold text-white">{story.title || 'Story title'}</p>
    </div>
  );
}

// Story cards on the home page
export default function StoriesManager() {
  const toast = useToast();
  const { stories, ready } = useStories({ all: true });
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const liveCount = ready ? stories.filter((s) => storyState(s) === 'live').length : 0;

  return (
    <>
      <PageHeader
        title="Stories"
        description={`Story cards on the home page. ${ready ? `${liveCount} live now.` : ''}`}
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
          {stories.map((s, i) => {
            const [tone, label] = STATE[storyState(s)];
            return (
              <li key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
                <button type="button" onClick={() => setEditing(s)} className="block rounded-lg text-left" aria-label={`Edit story ${s.title}`}>
                  <StoryThumb story={s} />
                </button>
                <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                  <Badge tone={tone}>{label}</Badge>
                  <MoveButtons label={s.title} first={i === 0} last={i === stories.length - 1} onUp={() => moveStory(s.id, -1)} onDown={() => moveStory(s.id, 1)} />
                </div>
                {(s.publishAt || s.expiresAt) && (
                  <p className="mt-1 px-0.5 text-xs text-slate-500">
                    {s.publishAt && `From ${formatDate(s.publishAt, true)}`}
                    {s.publishAt && s.expiresAt && <br />}
                    {s.expiresAt && `Until ${formatDate(s.expiresAt, true)}`}
                  </p>
                )}
                <div className="mt-auto flex gap-1 pt-2">
                  <Button size="sm" variant="ghost" icon="edit" className="flex-1" onClick={() => setEditing(s)}>Edit</Button>
                  <Button size="sm" variant="ghost" icon="trash" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(s)} aria-label={`Delete story ${s.title}`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && <StoryModal story={editing} index={stories.length} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={`Delete “${toDelete?.title}”?`}
        message="It will be removed from the website. To hide it for now, edit it and turn off Published."
        confirmLabel="Delete story"
        onConfirm={async () => {
          await deleteStory(toDelete.id);
          toast({ title: 'Story deleted', description: toDelete.title });
        }}
      />
    </>
  );
}

function StoryModal({ story, index, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: story.title ?? '',
    tag: story.tag ?? '',
    caption: story.caption ?? '',
    link: story.link ?? '',
    image: story.image ?? null,
    bg: story.bg ?? STORY_GRADIENTS[index % STORY_GRADIENTS.length],
    status: story.status ?? 'published',
    publishAt: toLocalInput(story.publishAt),
    expiresAt: toLocalInput(story.expiresAt),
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
      <form onSubmit={save} noValidate className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <SingleImageUploader
            label="Image (9:16)"
            value={form.image}
            onChange={set('image')}
            fallback={form.bg}
            onError={(m) => toast({ title: 'Image not added', description: m, tone: 'error' })}
            hint="Tall images (e.g. 1080×1920) look best. Without an image, a color gradient is shown."
          />
          {!form.image && (
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Background color">
              {STORY_GRADIENTS.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={form.bg === g}
                  aria-label={`Gradient ${i + 1}`}
                  onClick={() => set('bg')(g)}
                  className={`h-8 w-8 rounded-full ring-offset-2 ${form.bg === g ? 'ring-2 ring-amber-500' : ''}`}
                  style={{ background: g }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          {errors.form && <Alert tone="error">{errors.form}</Alert>}
          <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
            <Input id="story-tag" label="Tag" value={form.tag} onChange={set('tag')} maxLength={20} placeholder="e.g. Offer" />
            <Input id="story-title" label="Title" required value={form.title} onChange={set('title')} error={errors.title} maxLength={60} placeholder="e.g. Free installation this month" />
          </div>
          <Textarea id="story-caption" label="Caption" rows={3} value={form.caption} onChange={set('caption')} maxLength={160} hint={`${form.caption.length}/160 · Shown when the story is opened.`} />
          <Input id="story-link" label="Button link (optional)" value={form.link} onChange={set('link')} error={errors.link} placeholder="/shop or https://…" hint="Adds a “Learn more” button to the story." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="story-from" label="Show from (optional)" error={errors.publishAt}>
              <input id="story-from" type="datetime-local" value={form.publishAt} onChange={set('publishAt')} className={inputClass(errors.publishAt)} />
            </Field>
            <Field id="story-until" label="Show until (optional)" error={errors.expiresAt}>
              <input id="story-until" type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} className={inputClass(errors.expiresAt)} />
            </Field>
          </div>
          <Toggle label="Published" description={form.status === 'published' ? 'Visible on the website (within the dates above).' : 'Hidden from the website.'} checked={form.status === 'published'} onChange={(on) => set('status')(on ? 'published' : 'draft')} />
        </div>
      </form>
    </Modal>
  );
}
