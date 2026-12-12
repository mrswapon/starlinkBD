import { z } from 'zod';

// GET /admin/audit-logs?limit=
export const auditListQuery = z.object({ limit: z.coerce.number().int().min(1).max(200).default(50) }).strict();
