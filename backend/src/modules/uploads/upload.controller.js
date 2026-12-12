// Signed Cloudinary upload for ONE image: the browser uploads straight to Cloudinary
// with this signature (the file never passes through the API).
import { signUpload } from '../../services/cloudinary.js';
import { ok } from '../../utils/ApiResponse.js';

export const sign = (req, res) => ok(res, signUpload(req.valid.body.folder));
