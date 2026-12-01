// Shared form rules (the API must validate again — never trust the client)
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;

export function emailError(email) {
  return EMAIL.test(email.trim()) ? undefined : 'Enter a valid email address.';
}

export function phoneError(phone) {
  return BD_PHONE.test(phone.replace(/[\s-]/g, '')) ? undefined : 'Enter a valid Bangladeshi number, e.g. 01712 345678.';
}

export function passwordError(password) {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use letters and at least one number.';
  return undefined;
}
