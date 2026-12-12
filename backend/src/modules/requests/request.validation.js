// Checks what the website forms and the admin Requests page send.
import { z } from 'zod';

const str = (max) => z.string().max(max).optional();

// "Talk to our team" form. `website` is a honeypot: hidden from people, bots fill it in.
export const supportRequestBody = z.object({ name: str(200), phone: str(40), location: str(200), plan: str(100), message: str(2000), website: str(200) }).strict();

// "Check the setup price" (home page → /pricing)
export const priceCheckBody = z.object({ address: z.string().max(300) }).strict();

// Allowed statuses on the admin Requests page
export const STATUSES = { support: ['new', 'in_progress', 'resolved'], priceCheck: ['new', 'contacted', 'closed'] };

// Admin note text: trimmed, max 1000 characters ('' when missing)
export const noteText = (body) => (typeof body?.text === 'string' ? body.text.trim().slice(0, 1000) : '');
