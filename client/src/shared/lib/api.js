// Shared API client used by both user and admin sides.
// credentials: 'include' sends the httpOnly auth cookies to the Express API.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function api(path, { method = 'GET', body, headers } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || 'Request failed');
  return data;
}
