// Admin: POST /api/v1/admin/uploads/sign — signature for one image upload.
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { signUploadBody } from './upload.validation.js';
import * as upload from './upload.controller.js';

export const uploadAdminRoutes = Router();

uploadAdminRoutes.post('/sign', validate({ body: signUploadBody }), upload.sign);
