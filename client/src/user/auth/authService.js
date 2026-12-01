// ─────────────────────────────────────────────────────────────────────────────
// TEMPORARY DEMO AUTH — runs only in the browser until the Express API exists.
// It stores ONLY name/email/phone in localStorage (never passwords) and accepts
// any valid-looking credentials. Do NOT ship this to production.
//
// When the backend is ready, replace each function body with an API call, e.g.
//   login:    api('/auth/login',    { method: 'POST', body })  -> user
//   register: api('/auth/register', { method: 'POST', body })  -> user
//   me:       api('/auth/me')                                   -> user | null
//   logout:   api('/auth/logout',   { method: 'POST' })
// The server sets the JWT in an httpOnly cookie, so nothing sensitive lives here.
// ─────────────────────────────────────────────────────────────────────────────

const SESSION_KEY = 'sb_demo_session';
const ACCOUNTS_KEY = 'sb_demo_accounts';
const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked — session just won't persist */
  }
}

export async function me() {
  return read(SESSION_KEY, null);
}

export async function login({ email }) {
  await delay();
  const key = email.trim().toLowerCase();
  const account = read(ACCOUNTS_KEY, {})[key];
  const user = account ?? { name: key.split('@')[0], email: key, phone: '' };
  write(SESSION_KEY, user);
  return user;
}

export async function register({ name, email, phone }) {
  await delay();
  const key = email.trim().toLowerCase();
  const accounts = read(ACCOUNTS_KEY, {});
  if (accounts[key]) throw new Error('An account with this email already exists. Please sign in.');
  const user = { name: name.trim(), email: key, phone: phone.trim() };
  write(ACCOUNTS_KEY, { ...accounts, [key]: user });
  write(SESSION_KEY, user);
  return user;
}

export async function logout() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {}
}
