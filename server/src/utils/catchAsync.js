// Express 5 already forwards rejected promises to the error handler, so this is
// optional. Kept for readability in controllers: router.get('/', catchAsync(list)).
export const catchAsync = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
