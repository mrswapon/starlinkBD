// Cloudinary (backend.md §8.3): signed direct uploads from the admin browser,
// a check that saved images really are ours, and deleting removed images.
// Files never pass through this server.
import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export const UPLOAD_FOLDERS = ['products', 'stories', 'services', 'plans'];
export const ALLOWED_FORMATS = 'jpg,png,webp';
// uploads go to <CLOUDINARY_FOLDER>/<products|stories>/… (default starlinkbd)
const ROOT = config.cloudinary.folder;

if (config.cloudinary.enabled) {
  cloudinary.config({ cloud_name: config.cloudinary.cloudName, api_key: config.cloudinary.apiKey, api_secret: config.cloudinary.apiSecret, secure: true });
}

function requireEnabled() {
  if (!config.cloudinary.enabled) {
    throw new ApiError(503, 'Image uploads are not set up yet. Add the Cloudinary keys in backend/.env.', { code: 'UPLOADS_OFF' });
  }
}

// What the browser needs to upload ONE file straight to Cloudinary (valid ~1 hour).
// Only the signed params are accepted by Cloudinary, so the folder and formats can't be changed.
export function signUpload(folder) {
  requireEnabled();
  const params = { timestamp: Math.round(Date.now() / 1000), folder: `${ROOT}/${folder}`, allowed_formats: ALLOWED_FORMATS };
  const signature = cloudinary.utils.api_sign_request(params, config.cloudinary.apiSecret);
  return { ...params, signature, apiKey: config.cloudinary.apiKey, cloudName: config.cloudinary.cloudName, uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/image/upload` };
}

// Only images uploaded to OUR cloud (only this server can sign uploads there), in a
// <root>/<products|stories>/ folder, can be saved. Any root is accepted so a test copy
// of the database can still save products that show live photos.
export function isOurImage(img, folder) {
  if (!config.cloudinary.enabled || !img || typeof img.url !== 'string' || typeof img.publicId !== 'string') return false;
  const prefix = `https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/`;
  const inFolder = new RegExp(`^[a-z0-9_-]{1,40}/${folder}/[^/]+$`).test(img.publicId);
  return img.url.startsWith(prefix) && inFolder && img.url.includes(img.publicId) && !/[\s"'<>]/.test(img.url);
}

// Deleting is stricter: only images in THIS server's folder. A test server
// (CLOUDINARY_FOLDER=starlinkbd-test) can never delete a live photo.
export const canDelete = (publicId) => typeof publicId === 'string' && publicId.startsWith(`${ROOT}/`);

// Clean + check an images array from a form: [{ url, publicId, alt }]
export function cleanImages(list, folder, max) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw ApiError.badRequest('Images are not in the right format.', { field: 'images' });
  if (list.length > max) throw ApiError.badRequest(`Use at most ${max} images.`, { field: 'images' });
  return list.map((img) => {
    if (!isOurImage(img, folder)) throw ApiError.badRequest('Upload images with the image picker.', { field: 'images' });
    return { url: img.url, publicId: img.publicId, alt: String(img.alt ?? '').trim().slice(0, 160) };
  });
}

// Delete images from Cloudinary AFTER the database change. Never throws.
export function destroyImages(publicIds = []) {
  if (!config.cloudinary.enabled) return;
  for (const id of new Set(publicIds.filter(canDelete))) {
    cloudinary.uploader.destroy(id, { invalidate: true }).catch((err) => logger.warn({ err: err.message, id }, 'Cloudinary delete failed'));
  }
}

// publicIds in `before` that are not in `after`
export const removedImages = (before = [], after = []) => {
  const keep = new Set(after.map((i) => i.publicId));
  return before.map((i) => i.publicId).filter((id) => id && !keep.has(id));
};
