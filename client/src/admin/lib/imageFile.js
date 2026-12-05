// Admin images (backend.md §8.3): shrink the picked file in the browser, then upload
// it STRAIGHT to Cloudinary with a one-time signature from our API. Only the
// returned { url, publicId } is saved with the product / story.
import { api } from '@/shared/lib/api';

export const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_MB = 8;

// File → smaller Blob (longest side maxSize px). PNG keeps transparency, the rest become JPEG.
export async function resizeImage(file, { maxSize = 1400, quality = 0.82 } = {}) {
  if (!ACCEPTED.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP image.`);
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`${file.name}: image is larger than ${MAX_FILE_MB} MB.`);

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`${file.name}: could not read this image.`));
      el.src = url;
    });
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob) throw new Error(`${file.name}: could not read this image.`);
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// folder: 'products' | 'stories'  →  { url, publicId, alt }
export async function uploadImage(file, { folder, maxSize = 1400 } = {}) {
  const blob = await resizeImage(file, { maxSize });
  const sig = await api('/admin/uploads/sign', { method: 'POST', body: { folder } }); // 503 when Cloudinary isn't set up

  const form = new FormData();
  form.append('file', blob, file.name);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('signature', sig.signature);
  form.append('folder', sig.folder);
  form.append('allowed_formats', sig.allowed_formats);

  let res;
  try {
    res = await fetch(sig.uploadUrl, { method: 'POST', body: form });
  } catch {
    throw new Error(`${file.name}: upload failed. Check your connection and try again.`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.secure_url) throw new Error(`${file.name}: upload failed. Please try again.`);
  return { url: data.secure_url, publicId: data.public_id, alt: '' };
}
