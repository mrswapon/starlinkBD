'use client';

import { useRef, useState } from 'react';
import Icon from './Icon';
import { Spinner } from './Button';
import { readImage, ACCEPTED, MAX_FILE_MB } from '@/admin/lib/imageFile';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// "photo.png: use a JPG..." -> translated, keeping the file name
function imageError(t, message = '') {
  const m = message.match(/^(.*): (use a JPG, PNG or WebP image\.|image is larger than (\d+) MB\.)$/);
  if (!m) return t(message);
  return m[3] ? t('{file}: image is larger than {mb} MB.', { file: m[1], mb: m[3] }) : t('{file}: use a JPG, PNG or WebP image.', { file: m[1] });
}

function useDropzone(onFiles) {
  const [over, setOver] = useState(false);
  return {
    over,
    props: {
      onDragOver: (e) => {
        e.preventDefault();
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      },
    },
  };
}

// Several images (products). First image = cover. images: [{ url, alt }]
// tall: 9:16 tiles (stories) instead of squares. maxSize: longest side in px after resizing.
export function MultiImageUploader({ label, images, onChange, max = 8, error, onError, tall = false, maxSize = 1400, hint, coverLabel }) {
  const t = useT();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function addFiles(files) {
    const room = max - images.length;
    if (room <= 0) return;
    setBusy(true);
    const added = [];
    for (const file of files.slice(0, room)) {
      try {
        added.push({ url: await readImage(file, { maxSize }), alt: '' });
      } catch (e) {
        onError?.(imageError(t, e.message));
      }
    }
    setBusy(false);
    if (added.length) onChange([...images, ...added]);
  }

  const drop = useDropzone(addFiles);
  const move = (i, dir) => {
    const next = [...images];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">{label ?? t('Images')}</p>
      <ul className={cn('grid gap-3', tall ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4')}>
        {images.map((img, i) => (
          <li key={img.url.slice(-32) + i} className={cn('group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100', tall ? 'aspect-[9/16]' : 'aspect-square')}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a data URL */}
            <img src={img.url} alt={t('Image {n}', { n: i + 1 })} className="h-full w-full object-cover" />
            <span className="absolute top-1.5 left-1.5 rounded bg-slate-900/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">{i === 0 ? coverLabel ?? t('Cover') : i + 1}</span>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5">
              <span className="flex">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('Move image {n} left', { n: i + 1 })} className="rounded p-1 text-white hover:bg-white/20 disabled:opacity-30">
                  <Icon name="chevronLeft" size={16} />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label={t('Move image {n} right', { n: i + 1 })} className="rounded p-1 text-white hover:bg-white/20 disabled:opacity-30">
                  <Icon name="chevronRight" size={16} />
                </button>
              </span>
              <button type="button" onClick={() => onChange(images.filter((_, j) => j !== i))} aria-label={t('Remove image {n}', { n: i + 1 })} className="rounded p-1 text-white hover:bg-red-500">
                <Icon name="trash" size={16} />
              </button>
            </div>
          </li>
        ))}
        {images.length < max && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              {...drop.props}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed text-sm transition-colors',
                tall ? 'aspect-[9/16]' : 'aspect-square',
                drop.over ? 'border-amber-500 bg-amber-50 text-amber-800' : error ? 'border-red-300 text-red-600' : 'border-slate-300 text-slate-500 hover:border-amber-400 hover:text-amber-700'
              )}
            >
              {busy ? <Spinner className="h-5 w-5" /> : <Icon name="plus" size={22} />}
              <span className="font-medium">{busy ? t('Adding…') : t('Add images')}</span>
              <span className="text-xs">{t('or drop here')}</span>
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept={ACCEPTED.join(',')} multiple hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
      <p className="mt-1.5 text-sm text-slate-500">
        {hint ?? t('JPG, PNG or WebP, up to {mb} MB each, max {max}. The first image is the cover. Square images look best.', { mb: MAX_FILE_MB, max })}
      </p>
    </div>
  );
}

// One image with a fixed-ratio preview (stories: 9/16). value: data URL | null
export function SingleImageUploader({ label, value, onChange, ratio = '9 / 16', fallback, onError, hint }) {
  const t = useT();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function pick(files) {
    if (!files[0]) return;
    setBusy(true);
    try {
      onChange(await readImage(files[0], { maxSize: 1080 }));
    } catch (e) {
      onError?.(imageError(t, e.message));
    } finally {
      setBusy(false);
    }
  }
  const drop = useDropzone(pick);

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">{label ?? t('Image')}</p>
      <div
        {...drop.props}
        className={cn('relative w-full overflow-hidden rounded-xl border bg-slate-100', drop.over ? 'border-amber-500 ring-2 ring-amber-200' : 'border-slate-200')}
        style={{ aspectRatio: ratio, background: value ? undefined : fallback }}
      >
        {value && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of a data URL
          <img src={value} alt={t('Selected')} className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 bg-gradient-to-t from-black/70 to-transparent p-3">
          <button type="button" onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 shadow hover:bg-slate-100">
            {busy ? <Spinner /> : <Icon name="image" size={16} />} {value ? t('Replace') : t('Upload image')}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-sm font-semibold text-red-600 shadow hover:bg-white">
              <Icon name="trash" size={16} /> {t('Remove')}
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept={ACCEPTED.join(',')} hidden onChange={(e) => { pick([...e.target.files]); e.target.value = ''; }} />
      {hint && <p className="mt-1.5 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}
