import { z } from 'zod';
import { UPLOAD_FOLDERS } from '../../services/cloudinary.js';

// POST /admin/uploads/sign { folder }
export const signUploadBody = z.object({ folder: z.enum(UPLOAD_FOLDERS) }).strict();
