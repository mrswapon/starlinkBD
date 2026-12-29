// Sign-in code settings shared by the website and the admin.
// The server enforces the real rules (backend/src/modules/auth/otp.service.js, RESEND_SECONDS in auth.service.js).
export const OTP_LENGTH = 6; // digits in an emailed code
export const RESEND_SECONDS = 60; // wait before "Send a new code" works again
