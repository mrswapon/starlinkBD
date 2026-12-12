// Checks what the website support form and the admin Requests page send.
import { z } from 'zod';

const str = (max) => z.string().max(max).optional();

// "Talk to our team" form. `website` is a honeypot: hidden from people, bots fill it in.
export const supportRequestBody = z.object({ name: str(200), phone: str(40), location: str(200), plan: str(100), message: str(2000), website: str(200) }).strict();

// Allowed statuses on the admin Requests page
export const STATUSES = ['new', 'in_progress', 'resolved'];

// Admin note text: trimmed, max 1000 characters ('' when missing)
export const noteText = (body) => (typeof body?.text === 'string' ? body.text.trim().slice(0, 1000) : '');
