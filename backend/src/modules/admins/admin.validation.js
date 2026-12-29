// Checks the Admins page forms (super admins only) and the invite-accept form.
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import { EMAIL } from '../../utils/schema.js';

// Invite: { email, name, role? }
export function parseInviteForm(body) {
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 120);
  const name = String(body?.name ?? '').trim().slice(0, 80);
  if (!EMAIL.test(email)) throw ApiError.badRequest('Enter a valid email address.', { field: 'email' });
  if (!name) throw ApiError.badRequest('Enter their name.', { field: 'name' });
  return { email, name, role: body?.role === 'super_admin' ? 'super_admin' : 'admin' };
}

// The emailed invite link → set name + password
export const acceptInviteBody = z.object({ name: z.string().max(200), password: z.string().max(200) }).strict();
