// Checks what the admin sign-in and My account pages send.
import { z } from 'zod';

const email = z.string().trim().max(120);
const password = z.string().min(1, 'Enter your password.').max(200);
const code = z.string().trim().regex(/^\d{6}$/, 'Enter all 6 digits.');
const token = z.string().min(10).max(2000);

export const loginBody = z.object({ email, password }).strict();
export const verifyLoginBody = z.object({ loginToken: token, code }).strict();
export const resendLoginBody = z.object({ loginToken: token }).strict();

export const forgotPasswordBody = z.object({ email }).strict();
export const verifyResetBody = z.object({ email, code }).strict();
export const resetPasswordBody = z.object({ email, resetToken: token, password: z.string().max(200) }).strict();

export const updateMeBody = z.object({ name: z.string().max(200) }).strict();
export const changePasswordBody = z.object({ current: z.string().max(200), next: z.string().max(200) }).strict();
