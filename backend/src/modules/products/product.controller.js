// Product request handlers: read the request → call the service → send the response.
import * as productService from './product.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';

// ── website ──
export const listPublished = catchAsync(async (req, res) => ok(res, await productService.listPublished(req.valid.query)));
export const getBySlug = catchAsync(async (req, res) => ok(res, await productService.getPublishedBySlug(req.valid.params.slug)));

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await productService.listAll()));

export const getOne = catchAsync(async (req, res) => ok(res, await productService.withCategory(await productService.getById(req.params.id))));

export const create = catchAsync(async (req, res) => {
  const doc = await productService.createProduct(req.body ?? {});
  await audit(req, 'Created product', { entity: 'product', entityId: doc._id, summary: doc.name });
  created(res, await productService.withCategory(doc));
});

export const update = catchAsync(async (req, res) => {
  const doc = await productService.updateProduct(req.params.id, req.body ?? {});
  await audit(req, 'Updated product', { entity: 'product', entityId: doc._id, summary: doc.name });
  ok(res, await productService.withCategory(doc));
});

export const remove = catchAsync(async (req, res) => {
  const doc = await productService.deleteProduct(req.params.id);
  await audit(req, 'Deleted product', { entity: 'product', entityId: doc._id, summary: doc.name });
  ok(res, null, 204);
});
