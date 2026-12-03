// validate({ body, query, params }) with Zod schemas. Use .strict() object schemas
// so unknown fields are rejected (no mass assignment).
// Parsed values are stored on req.valid (Express 5's req.query is read-only):
//   router.post('/', validate({ body: createSchema }), (req) => req.valid.body)
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    req.valid[part] = schemas[part].parse(req[part] ?? {}); // ZodError → errorHandler → 400
  }
  next();
};
