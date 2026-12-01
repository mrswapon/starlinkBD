// Read a picked image file, shrink it and return a JPEG/PNG data URL.
// DEMO: images are kept in the browser. Phase 4: upload the file to cloud storage
// (POST /api/v1/admin/uploads) and keep only the returned URL.

export const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_MB = 8;

export async function readImage(file, { maxSize = 1400, quality = 0.82 } = {}) {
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
    // Keep transparency for PNGs, otherwise JPEG (much smaller)
    return file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
