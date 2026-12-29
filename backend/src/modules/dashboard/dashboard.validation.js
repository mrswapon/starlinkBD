// GET /admin/earnings query
import { z } from 'zod';

export const earningsQuery = z
  .object({
    view: z.enum(['day', 'month', 'year']).default('day'),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    month: z.coerce.number().int().min(0).max(11).optional(),
    kind: z.enum(['all', 'plan', 'shop', 'service']).default('all'),
    basis: z.enum(['live', 'completed']).default('live'),
  })
  .strict();
