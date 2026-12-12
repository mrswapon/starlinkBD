// Website: GET /api/v1/settings/public — site texts (English + *Bn), FAQs, shipping fee.
import { Router } from 'express';
import * as settings from './settings.controller.js';

export const settingsRoutes = Router();

settingsRoutes.get('/public', settings.get);
