// Website: GET /api/v1/stories — published stories, in order.
import { Router } from 'express';
import * as story from './story.controller.js';

export const storyRoutes = Router();

storyRoutes.get('/', story.listPublished);
