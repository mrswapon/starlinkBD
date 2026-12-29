# StarlinkBD backend (API)

Express 5 + MongoDB (Mongoose). Serves the website and the admin dashboard at `/api/v1`.

## Run it

```bash
cp .env.example .env     # then fill in the values
npm install
npm run dev              # http://localhost:5000/api/v1  (restarts on save)
npm test                 # all tests, on an in-memory MongoDB (your data is never touched)
```

Other scripts: `npm run dev:test` (API on the test database), `npm run seed`, `npm run check` (tests the `.env` connections), `npm run db:backup`.

## Folder structure

```
backend/
├── .env / .env.example      settings and secrets (never commit .env)
├── tests/                   one test file per area (auth, orders, admin…)
├── backups/                 database backups (git-ignored: real customer data)
└── src/
    ├── server.js            start: listen on the port, connect MongoDB, shut down cleanly
    ├── app.js               the Express app: security headers, logging, JSON, rate limit, routes, errors
    │
    ├── routes/
    │   ├── index.js         EVERY URL in one list → which module handles it
    │   └── admin.routes.js  every /admin URL (signed-in admins only)
    │
    ├── modules/             one folder per feature (see "Inside a module")
    │   ├── auth/            website customers: register, sign in, forgot password
    │   ├── admin-auth/      admins: sign in with emailed code, My account, invite links
    │   ├── admins/          Admins page: invite, roles, deactivate (super admins)
    │   ├── customers/       Customers page: list, detail, block
    │   ├── categories/  products/  plans/  stories/  settings/   website content
    │   ├── pricing/         setup price + the price quote for an address
    │   ├── orders/          checkout, My orders, admin Orders page
    │   ├── requests/        support form + price-check leads, admin Requests page
    │   ├── notifications/   the customer's order updates (website bell)
    │   ├── alerts/          the team's alerts (admin bell) + who gets emails / SMS
    │   ├── dashboard/       Dashboard numbers, sidebar counts, Earnings
    │   ├── audit/           activity log (who did what)
    │   ├── uploads/         Cloudinary upload signature
    │   └── health/          /health for uptime monitors
    │
    ├── models/index.js      every database model in one import (seed, tests)
    ├── middlewares/         run before handlers: auth, authorize, validate, rate limits, errors
    ├── services/            shared infrastructure: email (mailer + emails/ templates), SMS,
    │                        Cloudinary, team alerts + customer notifications, delivery queue, Sentry
    ├── utils/               small helpers: ApiError, ApiResponse, catchAsync, logger, tokens, dates
    ├── config/              env.js (checked settings), db.js (MongoDB), cookies.js
    ├── seed/                starting content + first super admin (`npm run seed`)
    └── scripts/             check.js (test .env connections), db.js (backup / restore)
```

## Inside a module

Every feature folder uses the same file names, so you always know where to look:

| File | What goes in it |
|---|---|
| `product.routes.js` | Website URLs: path → middleware → controller. No logic. |
| `product.admin.routes.js` | Admin URLs (mounted in `routes/admin.routes.js`). No logic. |
| `product.validation.js` | Checks and cleans what the browser sends (Zod schemas, form parsers). |
| `product.controller.js` | Request handlers: read `req` → call the service → send the response, write the activity log. |
| `product.service.js` | The business rules and database work. Never touches `req` / `res`. |
| `product.model.js` | The Mongoose model (database shape and indexes). |

A module only has the files it needs (e.g. `health/` has no model).

**One request, step by step:** `routes/index.js` → `<module>.routes.js` → middlewares (rate limit, sign-in, `validate`) → `<module>.controller.js` → `<module>.service.js` → `<module>.model.js` → response `{ success, data }`. Errors are thrown as `ApiError` and turned into `{ success: false, message, code, field }` by `middlewares/errorHandler.js`.

## Adding a new feature

1. Create `src/modules/<name>/` with the files above (copy `plans/` — it is the simplest complete example).
2. Add one line to `routes/index.js` (website) and/or `routes/admin.routes.js` (admin).
3. Export the model from `models/index.js`.
4. Add a test in `tests/`.
