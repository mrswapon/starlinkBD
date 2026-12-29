// Standard success shape: { success: true, data }  (backend.md §9)
export function ok(res, data = null, status = 200) {
  if (status === 204) return res.status(204).end();
  return res.status(status).json({ success: true, data });
}

export const created = (res, data) => ok(res, data, 201);

// Lists: { items, page, limit, total }
export const paged = (res, { items, page, limit, total }) => ok(res, { items, page, limit, total });
