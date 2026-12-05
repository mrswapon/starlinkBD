// Errors the client is allowed to see. Thrown anywhere, turned into JSON by errorHandler:
//   throw new ApiError(409, 'An account with this email already exists. Please sign in.', { code: 'EMAIL_TAKEN', field: 'email' })
// Keep messages identical to the frontend demo services — the website translates
// them to Bangla by matching this exact English text (backend.md §8.5).
export class ApiError extends Error {
  constructor(status, message, { code, field, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
    this.details = details;
  }

  static badRequest(message, opts) { return new ApiError(400, message, { code: 'VALIDATION', ...opts }); }
  static unauthorized(message = 'Please sign in to continue.', opts) { return new ApiError(401, message, { code: 'UNAUTHENTICATED', ...opts }); }
  static forbidden(message = 'You don’t have access to this.', opts) { return new ApiError(403, message, { code: 'FORBIDDEN', ...opts }); }
  static notFound(message = 'Not found.', opts) { return new ApiError(404, message, { code: 'NOT_FOUND', ...opts }); }
  static conflict(message, opts) { return new ApiError(409, message, { code: 'CONFLICT', ...opts }); }
}
