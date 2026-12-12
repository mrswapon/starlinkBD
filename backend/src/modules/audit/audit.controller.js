// Activity log request handler (Admins page, super admins only).
import { listRecent } from './audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

export const list = catchAsync(async (req, res) => ok(res, await listRecent(req.valid.query.limit)));
