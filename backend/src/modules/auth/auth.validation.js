// Checks what the website sign-up / sign-in / forgot-password forms send.
import { z } from 'zod';

const email = z.string().trim().max(120);
const code = z.string().trim().regex(/^\d{6}$/, 'Enter all 6 digits.');
const token = z.string().min(10).max(2000);
const str = (max) => z.string().max(max);

export const registerBody = z.object({ name: str(200), email, phone: str(40), password: str(200) }).strict();
export const verifyBody = z.object({ email, code }).strict();
export const emailBody = z.object({ email }).strict();
export const loginBody = z.object({ email, password: str(200) }).strict();
export const resetPasswordBody = z.object({ email, resetToken: token, password: str(200) }).strict();
