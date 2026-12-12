// Website: /api/v1/products — published products only, no sign-in.
//   GET /products?category=<slug>&featured=true&slugs=a,b,c
//   GET /products/:slug
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { productQuery, slugParams } from './product.validation.js';
import * as product from './product.controller.js';

export const productRoutes = Router();

productRoutes.get('/', validate({ query: productQuery }), product.listPublished);
productRoutes.get('/:slug', validate({ params: slugParams }), product.getBySlug);
