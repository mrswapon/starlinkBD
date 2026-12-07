# StarlinkBD — Backend Guide (Phase 4)

How to build the Express + MongoDB API and connect it to the website and the admin panel, step by step.

> **Read with:** [plan.md](plan.md) (phases, rules, decisions). This file is the detailed "how" for Phase 4.
> **Status:** the frontend is complete and runs on demo data in the browser. `server/` only has placeholder files, so the backend starts from zero.
> Tick each `[ ]` as you finish it. **Hosting, deployment and launch:** [deploy.md](deploy.md).

---

## Contents

1. [The big picture](#1-the-big-picture)
2. [Decide before you start](#2-decide-before-you-start)
3. [Step-by-step plan](#3-step-by-step-plan) ← **start here**
4. [Server folder structure](#4-server-folder-structure)
5. [Database models](#5-database-models)
6. [Authentication flows](#6-authentication-flows)
7. [API reference (endpoint ↔ frontend function)](#7-api-reference)
8. [Main business flows](#8-main-business-flows)
9. [Response and error format](#9-response-and-error-format)
10. [Connecting the frontend](#10-connecting-the-frontend)
11. [Security checklist](#11-security-checklist)
12. [Environment variables](#12-environment-variables)
13. [Testing](#13-testing)
14. [Demo code to delete at the end](#14-demo-code-to-delete-at-the-end)

---

## 1. The big picture

```mermaid
flowchart LR
  B[Browser<br/>website + admin] -->|pages| N[Next.js<br/>client/ :3000]
  B -->|/api/v1/* same domain| N
  N -->|rewrite /api/v1/*| E[Express API<br/>server/ :5000]
  E --> M[(MongoDB)]
  E --> C[Cloudinary<br/>images]
  E --> R[Email provider<br/>OTP + order emails]
  B -.->|direct signed upload| C
```

**Key ideas**

- **One domain.** The browser only talks to your domain. Next.js forwards `/api/v1/*` to Express (a rewrite in `next.config.mjs`; in production, Nginx or your host can do the same). Because of this:
  - login cookies are **first-party**: no CORS problems and no third-party cookie blocking;
  - the admin stays on the same domain at the secret path (rule D2).
- **The backend is the real security.** The secret admin path only hides the login page. Every `/api/v1/admin/*` route must check for a valid admin session.
- **Only service files change.** Components already call services (`contentService`, `opsService`, `authService`, `adminAuthService`). To integrate, you replace the *body* of each service function with an API call. No screen needs a redesign.
- **The server copies the demo logic.** The demo services already contain the business rules: price calculation, stock checks, order numbers, status flow and validation messages. Use them as your spec and move each rule to the server.

---

## 2. Decide before you start

| # | Decision | My suggestion | Why |
|---|---|---|---|
| D7 | Image storage | **Cloudinary** (free tier) | Signed direct uploads, automatic resizing (`f_auto,q_auto`), simple SDK. S3 needs more setup (CloudFront, resizing). |
| D8 | Email provider | **Resend** or **Brevo** (free tiers) | Simple API, good deliverability. Verify your domain (SPF/DKIM) before launch. Use **Mailpit** locally to catch emails. |
| — | Database | **MongoDB Atlas** (free M0) for dev and prod, or Docker locally | Atlas is a replica set, so **transactions** work (needed for orders + stock). |
| — | Password hashing | **argon2** (or `bcrypt` cost 12) | Industry standard. |
| — | Validation | **Zod** | Already planned (rule 6). |
| — | Frontend data fetching | **SWR** | Small, gives caching + `mutate()` after admin saves. Replaces the demo `useSyncExternalStore` stores. |
| — | Users vs admins | **Two collections: `customers` and `admins`** | Differs from plan.md §5, which has one `users` collection with a role. Separate collections mean a customer account can never be turned into an admin by a bug, and admin login only queries `admins`. The frontend already treats them separately. |
| D10 | Hosting | Decide at Phase 6 (e.g. VPS + Nginx, or Vercel for Next.js + Render/Railway for Express) | — |

---

## 3. Step-by-step plan

Build in this order. Each step ends with something you can **see working**. Don't move on until the "Done when" check passes.

### Step 0: Prepare accounts and tools
- [x] Create a MongoDB Atlas cluster (or `docker run -d -p 27017:27017 mongo:8 --replSet rs0` and run `rs.initiate()`)
- [x] Create a Cloudinary account (cloud name, API key, API secret)
- [ ] Create a Resend/Brevo account; for local dev run **Mailpit** (`docker run -p 8025:8025 -p 1025:1025 axllent/mailpit`) and open http://localhost:8025
- [ ] Install an API client: **Bruno**, Postman or the Thunder Client VS Code extension

**Done when:** you can connect to MongoDB with MongoDB Compass.

### Step 1: Server project setup ✅ (done)
- [x] `server/package.json` (`"type": "module"`, Node ≥ 22); scripts: `npm run dev` (auto-restart with `node --watch` + readable logs), `npm start`, `npm test`
- [x] Installed: `express@5 mongoose zod helmet cookie-parser express-rate-limit pino pino-http dotenv`; dev: `vitest supertest pino-pretty`. The rest (`argon2`, `jsonwebtoken`, `cloudinary`, email SDK) is installed in the step that needs it.
  - `express-mongo-sanitize` and `hpp` **don't work with Express 5**. They are replaced by `middlewares/sanitize.js` (rejects `$`/`.` keys), Mongoose `sanitizeFilter`, the `simple` query parser and Zod validation.
- [x] `config/env.js` (Zod-checked env; the server won't start with a bad value), `config/db.js` (connects with a retry every 5 s; the API keeps running without a database)
- [x] `app.js`: helmet (strict API headers), request logs without headers or cookies, JSON-only guard (CSRF), 100 kb body limit, cookie parser, sanitizer, `Cache-Control: no-store`, global rate limit, 404 + central error handler in the §9 format
- [x] `middlewares/`: `errorHandler`, `notFound`, `validate` (Zod → `req.valid`), `rateLimiter` (api, login, otp, form), `sanitize`, `jsonOnly`
- [x] `utils/`: `ApiError`, `ApiResponse` (`ok`, `created`, `paged`), `catchAsync`, `logger`
- [x] `GET /api/v1/health` → `{ success: true, data: { status: 'ok', db: 'connected' | 'connecting' | 'disconnected', uptime } }`
- [x] `server.js`: graceful shutdown on Ctrl+C or a host restart
- [x] Tests (`tests/app.test.js`, 7 passing): health, 404, security headers, bad JSON, non-JSON body, operator injection, body size

**Done when:** `cd server && npm run dev`, then `curl localhost:5000/api/v1/health` returns `"status":"ok"`. ✅ (`db` shows `connecting` until MongoDB from Step 0 is running.)

**Still placeholders from the first plan:** `middlewares/auth.js`, `authorize.js`, `utils/tokens.js`, `seed/createAdmin.js` and `modules/auth|admin|user`. They get filled or replaced in Steps 3, 5 and 7. `modules/user` is replaced by `customers` + `admins` (§2).

### Step 2: Connect Next.js to the API ✅ (done)
- [x] `client/next.config.mjs`: `rewrites()` forwards `/api/v1/:path*` to `${API_ORIGIN}/api/v1/:path*`. `API_ORIGIN` is **server-only** (default `http://localhost:5000`).
- [x] `client/.env.local` and `.env.example`: removed `NEXT_PUBLIC_API_URL`, added `API_ORIGIN`. The browser never learns where the API runs.
- [x] `client/src/shared/lib/api.js` rewritten:
  - same-origin `fetch('/api/v1/…')`;
  - throws `ApiError` with `message`, `code`, `field`, `status` (status 0 / `NETWORK` when offline);
  - on 401 `TOKEN_EXPIRED`, does one shared refresh (admin and customer separately), then retries;
  - unwraps `{ data }`;
  - exports `fetcher` for SWR.
- [x] Root `package.json` with `concurrently`: `npm run dev` at the repo root starts the website (yellow `web`) and the API (cyan `api`) together. `npm test` runs the server tests.
- [x] Checked: cookies pass through the rewrite in both directions (`Set-Cookie` back to the browser, `Cookie` to the API); the security headers and error codes arrive unchanged.

**Done when:** http://localhost:3000/api/v1/health in the browser shows `"status":"ok"`. ✅

**Production note (visitor IP):** Next.js passes `X-Forwarded-For` through but doesn't add the visitor's IP itself. In production, put Nginx (or your host's proxy) in front and make it **set** the header (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`). Otherwise visitors could fake their IP and dodge the rate limits. Then set `TRUST_PROXY` to match your setup (see §11).

### Step 3: Models + seed data ✅ (done 2026-12-05)
- [x] Write all Mongoose models from §5 with indexes
- [x] `seed/index.js`:
  - copies the starting content (categories, products, plans, stories, settings, including all `*Bn` Bangla fields) from `client/src/shared/data/seed.js`. That file has no imports, so you can import it directly or copy it into `server/src/seed/content.js`;
  - creates the **first super admin** from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars, only if no admin exists;
  - never runs in production unless you pass `--force`.
- [x] Don't seed the demo customers, orders and requests (`opsSeed.js`), or the 120 demo products (`demoProducts.js`). They are fake data for the demo only.
- [x] Seed the `pricing` defaults and empty `alertSettings` (both in `seed.js`).

**What was built (notes):**
- 18 models in `server/src/modules/<feature>/<name>.model.js`, all exported from `server/src/models.js`. Shared pieces (clean JSON with `id`, money = whole taka, notes, images, `slugify`) in `server/src/utils/schema.js`. Secrets (`passwordHash`, token/code hashes) are `select: false` and never in JSON.
- Order numbers: `nextSeq('order')` in `orders/counter.model.js` — one atomic update, first order `SB-1001`.
- Content copy: `npm run seed:sync` writes `server/src/seed/content.js` from the client seed **without** the demo products (the client file now imports `demoProducts.js`, so it can't be imported directly).
- Commands: `npm run seed` (adds only what's missing — safe to repeat), `npm run seed:reset` (re-creates content; never touches admins, customers or orders), `npm run check` (MongoDB + SMTP; `npm run check -- you@example.com` sends a test OTP email).
- Email: `nodemailer` over SMTP (`SMTP_*` in `.env`), `utils/mailer.js` (`sendMail`, `verifyMail`), OTP template `utils/emails/otp.js` (EN + BN). Empty `SMTP_HOST` in development = emails printed in the log.
- Tests: `tests/models.test.js`, `tests/seed.test.js`, `tests/mail.test.js` use **mongodb-memory-server** (a temporary replica set, so transactions are tested too). 23/23 pass.

**Done when:** `npm run seed` fills the database and you can see the documents in Compass.

### Step 4: Public read APIs, then the website reads from the database ✅ (done 2026-12-05)
- [x] `GET /categories`, `/products`, `/products/:slug`, `/plans`, `/stories`, `/settings/public` (published items only)
- [x] Frontend: in `contentService.js`, change the **read hooks** (`useCategories`, `useProducts`, `useProduct`, `usePlans`, `useStories`, `useSettings`) to SWR + `api()`. Keep `localize()` on the client: the API returns both English and `*Bn` fields.
- [x] Cart: `getPublishedProduct(slug)` is synchronous today. Change the cart to load its lines with `GET /products?slugs=a,b,c` (see §10.4).

**Done when:** you change a product name in Compass, reload `/shop`, and see the new name in both English and Bangla. ✅ Tested (name changed in MongoDB → `/shop` showed it in EN and BN).

**What was built (notes):**
- Server: `src/routes/public.routes.js` (all six GETs, Zod-validated query: `category`, `featured`, `slugs` ≤ 50; unknown params → 400) + `modules/products/product.service.js` (`toPublicProduct` adds `categoryId`, populated `category`, `inStock`). Our own `$in` filter is wrapped in `mongoose.trusted()` because `sanitizeFilter` is on. DB down → 503 after 3 s (`bufferTimeoutMS`). Tests: `tests/public.test.js`.
- Client: SWR. Website hooks read the API; **admin hooks (`{ all: true }`, `{ admin: true }`, `useProductById`) still read the demo store until Step 6**, so admin screens keep showing what they save. New `useProductsBySlugs()` for the cart; `addToCart(slug, qty, product)` takes the product from the page.
- **Temporary bridges (remove in Step 6 / Step 8):**
  - Admin edits to products/plans/stories/settings are saved in the browser demo store and **don't reach the website** until Step 6.
  - Plan checkout sends the chosen plan's details to the demo `placeOrder()` (`plan:` param), because the demo store doesn't know MongoDB plan ids. Step 8's `POST /orders` looks the plan up in the database and ignores browser prices.
  - Shop orders are still checked against the demo store's products (same 8 real products/slugs).

### Step 5: Admin authentication ✅ (done 2026-12-05)
- [x] `admins` model, `sessions`, `otps`, email sender (`utils/mailer.js`), the `requireAdmin` middleware
- [x] Login → OTP email → session cookie; `me`; logout; forgot/verify/reset password; lockout after 5 tries for 15 min (`adminConfig.js` values)
- [x] My account: change name, change password (signs out other sessions), sign out all devices
- [x] Frontend: replace the function bodies in `admin/auth/adminAuthService.js`; remove `DEMO_ADMIN` and the demo code box

**Done when:** you sign in at `/<ADMIN_PATH>/login` with the seeded super admin, get the code in Mailpit, and land on the dashboard. A wrong password 5 times locks the account. ✅ Tested in the browser (code → dashboard, reload keeps the session, sign out of all devices, lockout in EN + BN).

**What was built (notes):**
- Server: `modules/admin-auth/adminAuth.service.js` + `adminAuth.routes.js` (all §7.3 routes except invites), `middlewares/auth.js` (`requireAdmin`: JWT + admin active + session still exists), `middlewares/authorize.js`, `config/cookies.js`, `utils/tokens.js` (purpose-bound JWTs, random refresh tokens stored as SHA-256), `utils/otp.js` (HMAC-hashed 6-digit codes, 10 min, 5 tries, one per email+purpose), `utils/audit.js` (sign-ins, password changes).
- Login token = short JWT tying step 2 to step 1; the code is used up on success. Reset token is void once the password changed (`passwordChangedAt`).
- Refresh rotation with reuse detection (`previousTokenHash`): replaying an old refresh token ends all of that admin's sessions. Sessions end after 8 h (no extension). The access cookie lives for the session; the JWT inside expires every 15 min and is refreshed automatically.
- Lockout: 5 wrong passwords → 15 min (account). IP+email limiter at 10 as a backstop.
- Env: `JWT_ACCESS_SECRET`, `OTP_SECRET`, `ADMIN_LOGIN_OTP` (must be true in production).
- Client: `adminAuthService.js` calls the API; demo login box and code boxes removed from the admin; My account has **Sign out of all devices**. A display-only copy of the admin (`sb_admin_session`) keeps names in the demo activity log until Step 9.
- Tests: `tests/adminAuth.test.js` (11 tests). Total 41/41.
- **Still demo until Step 9:** invites (`getInvite`/`acceptInvite`) and the Admins list — new admins can't be invited for real yet.

### Step 6: Admin content management + uploads + audit log ✅ (done 2026-12-05; Cloudinary connected 2026-12-07)
- [x] CRUD + move up/down for products, categories, plans, stories; `GET/PUT /admin/settings` (including the `bn` object, FAQs and home questions)
- [x] `POST /admin/uploads/sign` for signed Cloudinary uploads; delete removed images from Cloudinary
- [x] Write an `auditLogs` entry for every admin change
- [x] Frontend: replace the **write functions** in `contentService.js` (`saveProduct`, `deleteProduct`, `saveCategory`, …, `saveSettings`) and call SWR `mutate()` after each save. `ImageUploader` keeps resizing in the browser, then uploads the file to Cloudinary instead of storing a data URL.

**Done when:** you create a product with 2 photos in the admin; it shows on `/shop` with Cloudinary URLs; the activity log shows "created product". ✅ Tested in the browser without photos (create → on /shop, edit price, delete; plan + headline edits show on the website; activity log). Photos: ✅ 2026-12-07 with the real Cloudinary account — a product with 2 photos showed on /shop with `res.cloudinary.com/.../starlinkbd/products/...` URLs; deleting it removed the photos from Cloudinary.

**What was built (notes):**
- Server: `routes/admin.routes.js` (everything under `/admin` behind `requireAdmin`), `modules/{products,categories,plans,stories,settings}/*.admin.js` (same rules + messages as the old demo functions), `utils/content.js` (sort order, move = renumber whole list), `utils/cloudinary.js` (signature with fixed folder `starlinkbd/<products|stories>` + `allowed_formats`; only URLs from our cloud + folder can be saved; removed images destroyed after the DB change), `GET /admin/audit-logs` (super admin).
- Env: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (all or none). Without them `POST /admin/uploads/sign` answers 503 "Image uploads are not set up yet…".
- Client: all content reads/writes use the API; saves refresh both admin lists and website data (SWR `mutate`). `admin/lib/imageFile.js` resizes in the browser and uploads straight to Cloudinary. `next.config.mjs` allows `res.cloudinary.com` images. "Reset demo content" removed. Activity log = API log + demo log (orders) until Step 9.
- **Bridge until Step 8:** shop checkout sends each line's product details so products created in the admin can be ordered through the demo order store.
- Tests: `tests/adminContent.test.js` (13 tests). Total 52/52.

### Step 7: Customer authentication ✅ (done 2026-12-05)
- [x] Register → verification code email → verify (signs in); login (403 `EMAIL_NOT_VERIFIED` re-sends a code); `me`; logout; forgot/verify/reset password; blocked accounts can't sign in
- [x] Frontend: replace the bodies in `user/auth/authService.js`

**Done when:** you register with a real inbox (or Mailpit), verify, sign out, sign in with the password, and reset the password. ✅ Tested in the browser (codes read from the server log in a test run; EN + BN errors).

**What was built (notes):**
- Server: `modules/auth/customerAuth.service.js` + `customerAuth.routes.js` (all §7.2 auth routes), `requireCustomer` / `optionalCustomer` in `middlewares/auth.js`, customer cookies `sb_at` (Path `/api/v1`) + `sb_rt` (Path `/api/v1/auth`) in `config/cookies.js`. Sessions last 7 days and renew on refresh; refresh rotation with stolen-token detection (same as admins). Customer password: 8+ chars with letters and a number.
- Re-registering an unverified email starts over; a verified one → 409 `EMAIL_TAKEN`. Resend and forgot-password send at most one code a minute (`sentRecently`). Login: wrong email/password → same 401; blocked → 403 `BLOCKED`; not verified → 403 `EMAIL_NOT_VERIFIED` + new code. Reset: single-use token, signs out everywhere, marks the email verified.
- Rate limits split: `otpLimiter` (sending codes, per IP+email, 8/h) and `verifyLimiter` (checking codes, 30/15 min).
- Client: `user/auth/authService.js` calls the API; `DemoCodeNotice.jsx` deleted (no demo code boxes left anywhere).
- **Bridge until Steps 8–9:** after sign-in the customer is copied into the demo store (`upsertCustomer`) so orders, My orders, notifications and Admin → Customers keep working.
- Tests: `tests/customerAuth.test.js` (10 tests). Total 62/62.
- Dev note: stop the API with Ctrl+C. Run it with `node --watch src/server.js` (or `npm run dev`); if port 5000 is "in use", an old process is still running — `lsof -iTCP:5000 -sTCP:LISTEN` shows it.

### Step 8: Orders + support form (website side) ✅ (done 2026-12-05)
- [x] `POST /orders`, a port of `placeOrder()`: server-side prices, a stock check inside a **transaction**, an atomic order-number counter, customer upsert
- [x] `GET /orders/mine`, `GET /orders/mine/:orderNo`
- [x] `POST /support-requests` (rate-limited, honeypot field)
- [x] `GET /pricing/quote?address=` and `POST /price-checks` (signed-in customer; same customer + address within 24 h counts once) — port of `pricingService.js`
- [x] Every new order, support request and price check also creates an **alert** (`alerts` collection, §8.6)
- [x] Frontend: `placeOrder`, `submitSupportRequest`, `useMyOrders`, `useMyOrder` in `opsService.js`; `getSetupQuote`, `recordPriceCheck` in `pricingService.js`

**Done when:** a guest is asked to sign in at checkout, places a cart order, and sees it under **My orders**; the product's stock went down; two orders can't oversell the last item. ✅ Browser: guest → sign in (form kept) → SB-1001 → My orders; stock 24 → 23. Overselling: `tests/orders.test.js` races two customers for the last item — exactly one wins. (Test data was removed from Atlas afterwards; stock + counter restored.)

**What was built (notes):**
- Server: `modules/orders/order.service.js` (`placeOrder` in a MongoDB transaction: stock taken with `stockQty >= qty`, counter `SB-xxxx` inside the same transaction, prices/fees from the DB; `toCustomerOrder` hides internal notes and admin names), `modules/requests/request.service.js` (support form, setup quote, price checks with the 24 h duplicate rule), `routes/customer.routes.js`, `utils/notify.js` (`createAlert` with channels from `alertSettings`, `notifyCustomer`). Unknown body fields are dropped; only the address is accepted for price checks.
- Honeypot: the support form has a hidden `website` field; filled in → answered 201 but not saved.
- Client: `placeOrder`, `submitSupportRequest`, `useMyOrders`, `useMyOrder` (opsService) and `getSetupQuote`, `recordPriceCheck` (pricingService) call the API; the checkout no longer sends prices or plan details. The price page note comes from the quote.
- **Bridge until Step 9:** after the API saves an order / support request / price check, a copy goes into the demo store (`mirrorOrder`, `mirrorSupportRequest`, `mirrorPriceCheck`) so Admin → Orders / Requests / Customers, the dashboard, the admin bell and the customer's bell keep working. Status changes made in the admin still happen in the demo store, so **My orders (API) keeps showing "Pending" until Step 9**. Setup pricing edits in the admin don't reach `/pricing/quote` until Step 9 either.
- Tests: `tests/orders.test.js` (10 tests). Total 72/72.

### Step 9: Admin operations ✅ (done 2026-12-07)
- [x] Orders list/detail, status change (pending → confirmed → completed, or cancelled + reason → **restock**), notes
- [x] Requests (support **and price checks**), customers (block/unblock), dashboard stats, sidebar counts
- [x] Setup pricing (`GET/PUT /admin/pricing`), alerts list + "seen" marker, alert settings (super admin)
- [x] Admins (super admin only): invite by email, resend, change role, deactivate; accept-invite page; audit log list
- [x] Frontend: the remaining `opsService.js` hooks and functions; `getInvite`/`acceptInvite` in `adminAuthService.js`

**Done when:** you confirm and cancel an order in the admin and the customer sees the new status (and the cancel reason) in **My orders**. ✅ Browser: SB-1002 confirmed, SB-1003 cancelled with "Product out of stock" → My orders + the customer's bell showed both; the cancelled item went back in stock.

**What was built (notes):**
- Server (all under `requireAdmin` in `routes/admin.routes.js`): `orders/order.admin.js` (list, detail, status change in a transaction with restock, notes; 409 for disallowed moves), `requests/request.admin.js` (support + price checks: status, assignee, notes), `customers/customer.admin.js` (order count + spent via aggregation, detail, block = sessions deleted), `dashboard/dashboard.admin.js` (`/dashboard`, `/counts`, `/earnings` — Bangladesh time via `utils/dhaka.js`), `pricing/pricing.admin.js`, `alerts/alert.admin.js` (`/alerts` with `seenAt`, `/alerts/seen`, `/alert-settings` super admin), `admins/admin.admin.js` (super admin: list, invite by email, resend, role, deactivate = sessions deleted, cancel invite; never yourself; always one active super admin). Invites: `GET /admin/auth/invites/:token` + `POST …/accept` (token stored hashed, 72 h, single use); email template `utils/emails/invite.js`; `ADMIN_PATH` now in `server/.env` for the link.
- Customer bell: `GET /notifications`, `POST /notifications/read` (created on order + every status change).
- Client: `opsService.js`, `alertService.js`, `notificationService.js`, `pricingService.js` and invites in `adminAuthService.js` all call the API. The demo copies (`mirror*`, `upsertCustomer`, `useDb`) are gone — **no screen reads the demo store any more**; `demoDb.js` and friends are unused and get deleted in Step 11. The Admins page says "Invite sent" (the link is only in the email). Bangla item names come from the API catalog.
- Tests: `tests/adminOps.test.js` (9 tests). Total 81/81.

### Step 10: Order emails + team alerts by email / SMS (Phase 5) ✅ (done 2026-12-07 — email live; SMS waits for a provider)
- [x] **Customer updates (§8.7):** email (+ optional SMS) when the order is received, confirmed, completed or cancelled (with the reason); the same events fill the website bell (`notifications`)
- [x] **Team alerts (§8.6):** for each new order, support request and price check, send an email and/or SMS to the recipients in **Admin → Alerts** (`alertSettings`)
- [x] Send **after** the database write succeeds; a failed email/SMS must never fail the order (log it on the alert instead and retry)

**Done when:** placing a test order sends the customer email and the team email + SMS, and the alert in Admin → Alerts shows "sent". ✅ Covered by `tests/delivery.test.js` (fake BulkSMSBD gateway + fake mailer): order → customer email + team email + SMS, deliveries "sent"; failures retried and recorded as "failed" without touching the order. Live: email goes through the Gmail SMTP already in `.env`; SMS needs a provider (below).

**What was built (notes):**
- `utils/delivery.js`: in-process queue — runs after the response, 3 tries (0 s / 5 s / 30 s), writes `deliveries[]` (`queued` → `sent` | `failed` + error) on the Alert / Notification; graceful shutdown waits up to 8 s for it.
- `utils/notify.js`: `createAlert` emails/texts the recipients from `alertSettings` (SMS only when `SMS_PROVIDER` is set); `notifyCustomer` emails the customer on received / confirmed / completed / cancelled, and texts confirmed / cancelled when `CUSTOMER_SMS=true`.
- Templates (EN + BN): `utils/emails/order.js` (items, delivery, total, monthly fees, cancel reason, link to the customer's order page, support phone) and `utils/emails/alert.js` (team email links into the admin panel; SMS without links).
- `utils/sms.js`: `SMS_PROVIDER` = '' (off) | `log` | `bulksmsbd` | `sslwireless`, plus `SMS_API_KEY`, `SMS_SENDER_ID`, `CUSTOMER_SMS`. Numbers normalised to `8801XXXXXXXXX`. Check the provider's current API docs when the account is opened.
- Admin → Alerts shows per alert "Email · Sent / Failed / Sending…" and warns when SMTP or SMS isn't set up.
- Tests: `tests/delivery.test.js` (4 tests). Total 85/85.

### Step 11: Remove the demo layer and test everything ✅ (done 2026-12-07)
- [x] Delete the files in §14; `grep -r "demo" client/src` should only find comments you meant to keep
- [x] Run the full manual test list in §13 in English and Bangla, on desktop and phone

**What was done (notes):**
- Deleted `demoDb.js`, `opsSeed.js`, `demoProducts.js`, `demoOtp.js` (constants moved to `client/src/shared/config/auth.js`), the admin display cache, 21 dead "demo" translations. `client/src/shared/data/seed.js` now holds only the starting content (copied to the server by `npm run seed:sync`, used by the website as loading fallbacks). `grep -ri demo client/src` → only `LegacyStorageCleanup.jsx`, which removes the old `sb_demo_*` browser keys once.
- Shop + product pages get titles from the API (`client/src/shared/lib/serverApi.js`, `use cache` + `cacheLife('minutes')`); product pages are prebuilt from the database. Placeholder params where Cache Components needs at least one.
- Page sweep: 26 pages (website + admin) × English/Bangla × desktop/phone — no errors, no sideways scroll, every page has an `h1` (shop + cart got one: `Section level={1}`).
- Flows (19 steps, all pass): register → code, forgot/reset, plan checkout, cart checkout, support form, My orders; admin login + code, products with 2 Cloudinary photos (edit, delete), categories, plans, stories with photo, settings in both language tabs, confirm/cancel orders → customer sees it, requests, block/unblock (customer signed out), invite → accept, My account, sign out; customer emails queued.
- Found + fixed: the general API limit (300 / 15 min per IP) was too low — a normal admin session and carrier NAT in Bangladesh hit it → now 3000; the sensitive routes keep their strict limits.
- ⚠ Lesson: the browser tests ran against the live Atlas database and one test click deleted the real **Standard Kit** product; it was restored with its original id, price and stock (the activity log keeps the entries). **From Step 12 on, run browser tests against a separate test database** (see Step 12).

### Step 12: Hardening before launch (Phase 6) ✅ (code done 2026-12-07 — the hosting parts are in deploy.md Phases C–G)
- [x] Separate databases: `starlinkbd` (live) and `starlinkbd_test` (browser tests). `MONGO_DB` overrides the name in `MONGO_URI`.
  - `npm run seed:test`: fills the test database (content + the first admin from `SEED_ADMIN_*`).
  - `npm run dev:test`: the API on the test database, with emails printed in the log (`SMTP_HOST=`), SMS off and uploads in `starlinkbd-test/`.
  - `npm run db:copy-to-test`: copies live → test when you need real-looking data (sign-in sessions and codes are left out).
  - A server only deletes Cloudinary photos inside its own `CLOUDINARY_FOLDER`, so a test server can't remove live photos. A `*_test` database is refused in production.
  - The test database has its own admin, `test-admin@starlinkbd.test`. Its password is the one used when it was seeded; the code arrives in the log.
- [x] §11 checked line by line (below). `npm audit`: 0 vulnerabilities in server and client.
- [x] Production env: the server refuses to start without https `APP_URL`, `ADMIN_PATH`, SMTP and `ADMIN_LOGIN_OTP=true`. `HOST=127.0.0.1` keeps the API behind Nginx. Indexes are built on boot (`autoIndex`), also in production.
- [x] Backups: `npm run db:backup` saves every collection as Extended JSON in `server/backups/` (git-ignored). `npm run db:restore -- <folder> --to <db>_test` restores it, and a target without `_test` needs `--live`. A restore was tested: all counts matched and IDs and dates kept their types. In production, also use Atlas backups and the nightly `mongodump` (deploy.md Phase F).
- [x] Monitoring:
  - `GET /api/v1/health` answers 503 when MongoDB is down, so uptime monitors alert.
  - Unexpected 500s, crashes and unhandled promises go to Sentry when `SENTRY_DSN` is set (no cookies, bodies or IPs are sent).
- [x] Website security headers (`client/next.config.mjs`): nosniff, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy, COOP, HSTS in production; the admin path also gets `X-Robots-Tag: noindex` and `no-store`. `X-Powered-By` is off.
  - No full CSP: Next.js inline scripts would need per-request nonces, which disables the prerendered pages.
- [ ] At deploy time (deploy.md): create the Sentry project and set `SENTRY_DSN`; add the UptimeRobot checks; use Atlas Flex backups; set Cloudflare rate limits. Optional: Sentry for the Next.js app (`@sentry/nextjs`).

---

## 4. Server folder structure

The current placeholder files already follow this layout; fill them in and add the missing modules.

```
server/
├── package.json  .env  .env.example
└── src/
    ├── server.js                 connect DB, start HTTP, graceful shutdown
    ├── app.js                    express(): helmet, json limit 100kb, cookieParser,
    │                             mongoSanitize, hpp, pino-http, routes, notFound, errorHandler
    ├── config/
    │   ├── env.js                Zod-validated env → config object (crash on missing vars)
    │   ├── db.js                 mongoose.connect + events
    │   └── cookies.js            cookie names + options (user vs admin)
    ├── middlewares/
    │   ├── auth.js               requireCustomer / optionalCustomer / requireAdmin
    │   ├── authorize.js          authorize('super_admin')
    │   ├── validate.js           validate({ body, query, params }) with Zod
    │   ├── rateLimiter.js        loginLimiter, otpLimiter, formLimiter, apiLimiter
    │   ├── errorHandler.js       ApiError → { success:false, message, code, field }
    │   └── notFound.js
    ├── utils/
    │   ├── ApiError.js  ApiResponse.js  catchAsync.js
    │   ├── tokens.js             sign/verify JWT, random tokens, sha256
    │   ├── otp.js                create/verify hashed 6-digit codes
    │   ├── mailer.js             sendMail() via Resend/Brevo (Mailpit in dev)
    │   ├── emails/               templates: otp, invite, orderPlaced, orderStatus (EN + BN)
    │   ├── audit.js              audit(req, action, entity, entityId, changes)
    │   └── slugify.js
    ├── modules/                  one folder per feature: *.model.js *.routes.js
    │   │                         *.controller.js *.service.js *.validation.js
    │   ├── auth/                 customer auth
    │   ├── admin-auth/           admin login, OTP, invite accept, account
    │   ├── customers/            admin: list, detail, block
    │   ├── admins/               super admin: invite, roles, deactivate
    │   ├── categories/  products/  plans/  stories/  settings/
    │   ├── orders/               public create + mine; admin list/status/notes
    │   ├── requests/             public support form; admin list/update/notes
    │   ├── dashboard/            stats + sidebar counts
    │   ├── uploads/              Cloudinary signature
    │   └── audit/                audit log list
    ├── routes/index.js           mounts public routes and /admin routes
    └── seed/                     index.js (content + first super admin), content.js
```

**Pattern per request:** `route → rateLimiter → validate(zod) → auth → controller (thin) → service (business rules) → model`. Controllers never contain business rules; services never touch `req`/`res`.

---

## 5. Database models

Every collection has `timestamps: true` (`createdAt`, `updatedAt`). Fields ending in **`Bn`** are the optional Bangla versions; empty means the website shows English. The frontend `localize()` function already handles this.

| Collection | Fields | Indexes / notes |
|---|---|---|
| **customers** | name, email, phone, passwordHash, emailVerified, status `active\|blocked`, district, lastLoginAt | `email` unique (lower-case) |
| **admins** | name, email, passwordHash, role `super_admin\|admin`, status `invited\|active\|disabled`, inviteTokenHash, inviteExpiresAt, failedLogins, lockedUntil, lastLoginAt | `email` unique. Never return `passwordHash`/tokens (`select: false`) |
| **sessions** | ownerType `customer\|admin`, owner (ObjectId), refreshTokenHash, userAgent, ip, expiresAt | TTL index on `expiresAt`; delete all of an owner's sessions = "sign out all devices" |
| **otps** | email, purpose `verify_email\|reset_password\|admin_login\|admin_reset`, codeHash, attempts, expiresAt | TTL index on `expiresAt` (10 min); max 5 attempts; one active code per email+purpose |
| **categories** | name, nameBn, slug, sortOrder | `slug` unique |
| **products** | name, nameBn, slug, category (ref), description, descriptionBn, highlights[], highlightsBn[], price (integer ৳), stockQty, featured, images[{url, publicId, alt}], status `draft\|published`, sortOrder | `slug` unique; `{status, sortOrder}`; `inStock` is computed (`stockQty > 0`) |
| **plans** | title, titleBn, description, descriptionBn, price (int or `null` = "Contact us"), billingPeriod `month\|year`, ctaType `order\|quote`, features[], featuresBn[], hardwareUpfront, kitMonthly, popular, status, sortOrder | `{status, sortOrder}` |
| **stories** | title, titleBn, caption, captionBn, images[{url, publicId, alt}] (max 10), link, bg (gradient fallback), status, sortOrder | `{status, sortOrder}` |
| **settings** | **one document** (`_id: 'site'`): phone, email, office, hours, heroTitle, heroSubtitle, heroHeadline, heroPoints, heroQuestions[{q,a}], setupPrompt, anywhereTitle, anywhereText, plansTitle/Lead, storiesTitle/Lead, contactTitle/Lead, shopTitle/Lead, orderInfo, orderImportant, orderArea, footerCopyright, footerNote, faqs[{q,a}], shippingFee, deliveryDays, **bn**{same text fields + faqs + heroQuestions} | The full field list is `SETTINGS_FIELDS` in `contentService.js` |
| **orders** | orderNo `SB-1001…`, kind `plan\|shop`, service, customer (ref), customerName, email, phone, shippingAddress{line1,line2,line3,city,district,postcode,country}, items[{product, slug, name, price, qty}] (**snapshots**), monthly{plan, service, kit, period}, subtotal, deliveryFee, total, status `pending\|confirmed\|completed\|cancelled`, cancelReason, statusHistory[{status, at, by, note}], notes[{text, by, at}] | `orderNo` unique; `{customer, createdAt}`; `{status, createdAt}` |
| **counters** | _id `'order'`, seq | `findOneAndUpdate({_id:'order'}, {$inc:{seq:1}}, {upsert:true, new:true})`, so order numbers never repeat |
| **supportRequests** | name, phone, location, plan, message, customer (optional ref), status `new\|in_progress\|resolved`, assignedTo (admin ref), notes[] | `{status, createdAt}` |
| **priceChecks** | address, customer (ref), name, email, phone, total (price shown), status `new\|contacted\|closed`, assignedTo (admin ref), notes[] | `{status, createdAt}`; `{customer, address, createdAt}` for the 24 h duplicate check |
| **pricing** | **one document** (`_id: 'pricing'`): kit, installation, travelInside, travelOutside (integer ৳), insideArea, insideAreaBn, note, noteBn | edited in Admin → Setup pricing |
| **alerts** | type `order\|request\|priceCheck`, title, detail, href (admin path), entityId, channels[] `email\|sms`, deliveries[{channel, to, status `queued\|sent\|failed`, error, at}] | `{createdAt: -1}`; keep 90 days (TTL) |
| **alertSettings** | **one document**: emails[] (max 10), phones[] (max 10, BD format), events{order, request, priceCheck: {email, sms}} | super admin only |
| *(on admins)* | alertsSeenAt | unread bell count = alerts newer than this |
| **notifications** | customer (ref), order (ref), orderNo, status `pending\|confirmed\|completed\|cancelled`, reason, readAt, deliveries[{channel, status, at}] | `{customer, createdAt: -1}`; keep the last 50 per customer |
| **auditLogs** | admin (ref), adminName, action, entity, entityId, summary, changes, ip, at | `{at: -1}`; keep 1 year (TTL optional) |

**Money:** store whole taka as integers (`52000`), never floats. The frontend already formats them with `formatPrice`.

---

## 6. Authentication flows

### 6.1 Sessions and cookies

| | Customer | Admin |
|---|---|---|
| Access token (JWT, 15 min) | cookie `sb_at`, `Path=/api/v1` | cookie `sb_admin_at`, `Path=/api/v1/admin` |
| Refresh token (random, stored hashed in `sessions`) | cookie `sb_rt`, 7 days, `Path=/api/v1/auth` | cookie `sb_admin_rt`, **8 hours**, no "remember me", `Path=/api/v1/admin/auth` |
| JWT payload | `{ sub, type:'customer' }` | `{ sub, type:'admin', role }` |

- All cookies: `HttpOnly`, `Secure` (production), `SameSite=Lax`.
- The **`Path`** keeps admin cookies from ever being sent to public endpoints, and the other way round.
- `requireAdmin` checks the JWT **and** re-loads the admin (status must be `active`), so a deactivated admin is out within one request.
- **Refresh rotation:** `POST /auth/refresh` checks the refresh cookie against `sessions` and issues a new pair. If an *old* (already rotated) token is used, delete all that owner's sessions: it was stolen.
- **CSRF:** `SameSite=Lax` plus JSON-only bodies (reject other `Content-Type` on POST/PUT/PATCH/DELETE) is enough here, because the API is same-origin.

### 6.2 Customer: register and verify

```mermaid
sequenceDiagram
  participant U as Customer
  participant W as Website
  participant A as API
  participant E as Email
  U->>W: name, email, phone, password
  W->>A: POST /auth/register
  A->>A: validate, hash password, create customer (emailVerified=false)
  A->>E: 6-digit code (stored hashed, 10 min)
  A-->>W: 201 { email }
  W->>U: /verify-email page
  U->>W: enters code
  W->>A: POST /auth/verify { email, code }
  A->>A: check hash, attempts, expiry → emailVerified=true
  A-->>W: 200 user + session cookies (signed in)
```

- Email already verified → 409 `EMAIL_TAKEN` ("An account with this email already exists. Please sign in.").
- Not yet verified → overwrite the pending account and send a new code.
- Resend: `POST /auth/verify/resend`, at most once per 60 s (`RESEND_SECONDS`).

### 6.3 Customer: sign in, forgot password
- `POST /auth/login { email, password }`:
  - wrong email or password → 401 "Invalid email or password." (never say which one);
  - not verified → 403 `EMAIL_NOT_VERIFIED`, plus send a new code;
  - blocked → 403 `BLOCKED`.
- Forgot password:
  1. `POST /auth/password/forgot` **always** returns 200, so nobody can test which emails exist.
  2. `POST /auth/password/verify { email, code }` returns `{ resetToken }`, valid 15 min and single use.
  3. `POST /auth/password/reset { email, resetToken, password }` sets the new password and **deletes all sessions**.

### 6.4 Admin: sign in (password + email code, D6)

```mermaid
sequenceDiagram
  participant AD as Admin
  participant P as /<ADMIN_PATH>/login
  participant A as API
  participant E as Email
  AD->>P: email + password
  P->>A: POST /admin/auth/login
  A->>A: locked? check password (count failures, lock 15 min after 5)
  A->>E: 6-digit code (purpose admin_login)
  A-->>P: 200 { otpRequired: true, loginToken } (5 min, single use)
  AD->>P: code
  P->>A: POST /admin/auth/login/verify { loginToken, code }
  A-->>P: 200 admin + admin cookies (8 h)
```

- The `loginToken` ties step 2 to step 1, so the code alone is useless. The frontend keeps it in `sessionStorage` (`pendingLoginEmail()` does this today).
- Same generic error for a wrong email, wrong password or disabled account.
- `ADMIN_LOGIN_OTP=false` (env) skips the code step, for local development only.

### 6.5 Admin: invite (no public registration, D4)
1. A super admin calls `POST /admin/admins { name, email, role }`. The API creates the admin with status `invited`, stores the **hash** of a random token (valid 72 h), and emails the link `https://<domain>/<ADMIN_PATH>/invite/<token>`.
2. The invited admin opens the link; the page calls `GET /admin/auth/invites/:token` and shows the name and email.
3. `POST /admin/auth/invites/:token/accept { name, password }`: status becomes `active` and the token is cleared.

The email link contains the secret admin path, so **send invites only to people you trust**.

---

## 7. API reference

Base URL is `/api/v1`. "Frontend" is the function whose **body** you replace. **Auth:** — public, **C** customer, **A** any admin, **SA** super admin.

### 7.1 Public content (website)

| Method & path | Auth | Frontend | Notes |
|---|---|---|---|
| GET `/health` | — | — | `{ ok: true }` |
| GET `/categories` | — | `useCategories` | sorted by `sortOrder` |
| GET `/products?category=&featured=&slugs=` | — | `useProducts`, cart | published only; `slugs=a,b` for the cart |
| GET `/products/:slug` | — | `useProduct` | 404 if draft/missing |
| GET `/plans` | — | `usePlans` | published |
| GET `/stories` | — | `useStories` | published |
| GET `/settings/public` | — | `useSettings` | everything except internal fields |
| POST `/support-requests` | — (optional C) | `submitSupportRequest` | rate limit 5/hour/IP + honeypot |
| GET `/pricing/quote?address=` | C | `getSetupQuote` | price for the address from the `pricing` document |
| GET `/notifications` | C | `useMyNotifications` | the signed-in customer's order updates (bell) |
| POST `/notifications/read` | C | `markNotificationsRead` | marks all as read |
| POST `/price-checks` `{ address }` | C | `recordPriceCheck` | saves the lead + alert; 24 h duplicate check; rate limit |

### 7.2 Customer auth and orders

| Method & path | Auth | Frontend (`user/auth/authService.js`, `opsService.js`) |
|---|---|---|
| POST `/auth/register` | — | `register` |
| POST `/auth/verify` | — | `verifyEmail` |
| POST `/auth/verify/resend` | — | `resendVerification` |
| POST `/auth/login` | — | `login` |
| POST `/auth/refresh` | refresh cookie | `api.js` (automatic) |
| POST `/auth/logout` | C | `logout` |
| GET `/auth/me` | C (401 → guest) | `me` |
| POST `/auth/password/forgot` · `/verify` · `/reset` | — | `requestPasswordReset`, `verifyResetCode`, `resetPassword` |
| POST `/orders` | C | `placeOrder` → `{ orderNo, total }` |
| GET `/orders/mine` | C | `useMyOrders` |
| GET `/orders/mine/:orderNo` | C | `useMyOrder` (only the owner's order, else 404) |

### 7.3 Admin auth and account (`admin/auth/adminAuthService.js`)

| Method & path | Auth | Frontend |
|---|---|---|
| POST `/admin/auth/login` | — | `login` |
| POST `/admin/auth/login/verify` | loginToken | `verifyLogin` |
| POST `/admin/auth/login/resend` | loginToken | `resendLoginCode` |
| POST `/admin/auth/refresh` | refresh cookie | `api.js` (automatic) |
| GET `/admin/auth/me` | A | `me` |
| POST `/admin/auth/logout` | A | `logout` |
| POST `/admin/auth/logout-all` | A | My account → sign out everywhere |
| PATCH `/admin/auth/me` `{ name }` | A | `updateProfile` |
| POST `/admin/auth/password/change` `{ current, next }` | A | `changePassword` (min 10 chars; ends other sessions) |
| POST `/admin/auth/password/forgot` · `/verify` · `/reset` | — | `requestPasswordReset`, `verifyResetCode`, `resetPassword` |
| GET `/admin/auth/invites/:token` | — | `getInvite` |
| POST `/admin/auth/invites/:token/accept` | — | `acceptInvite` |

### 7.4 Admin content (`contentService.js` write functions)

| Method & path | Auth | Frontend |
|---|---|---|
| GET `/admin/products?status=&category=&q=` · GET `/admin/products/:id` | A | `useProducts({ all:true })`, `useProductById` |
| POST `/admin/products` · PUT `/admin/products/:id` | A | `saveProduct` (no `id` = create) |
| DELETE `/admin/products/:id` | A | `deleteProduct` (also delete its Cloudinary images) |
| GET/POST `/admin/categories` · PUT/DELETE `/admin/categories/:id` | A | `saveCategory`, `deleteCategory` (409 if products use it) |
| POST `/admin/categories/:id/move` `{ dir: -1\|1 }` | A | `moveCategory` |
| GET/POST `/admin/plans` · PUT/DELETE `/admin/plans/:id` · POST `/:id/move` | A | `usePlans({all:true})`, `savePlan`, `deletePlan`, `movePlan` |
| GET/POST `/admin/stories` · PUT/DELETE `/admin/stories/:id` · POST `/:id/move` | A | `useStories({all:true})`, `saveStory`, `deleteStory`, `moveStory` |
| GET `/admin/settings` · PUT `/admin/settings` | A (PUT: decide if only SA) | `useSettings`, `saveSettings` |
| POST `/admin/uploads/sign` `{ folder }` | A | `ImageUploader` (see §8.3) |

### 7.5 Admin operations (`opsService.js`)

| Method & path | Auth | Frontend |
|---|---|---|
| GET `/admin/dashboard` | A | `useDashboard` (KPIs, 14-day sales, low stock, recent orders, open requests) |
| GET `/admin/counts` | A | `useOpsCounts` (sidebar badges) |
| GET `/admin/earnings?view=day\|month\|year&year=&month=&kind=all\|plan\|shop&basis=live\|completed` | A | `useEarnings` (Admin → Earnings: rows per day/month/year, totals, previous-period comparison). Use a MongoDB aggregation (`$match` + `$group` by `$dateTrunc` in the `Asia/Dhaka` timezone) |
| GET `/admin/orders?status=&q=&page=&limit=` | A | `useOrders` |
| GET `/admin/orders/:id` | A | `useOrder` |
| PATCH `/admin/orders/:id/status` `{ status, reason? }` | A | `updateOrderStatus` (§8.2) |
| POST `/admin/orders/:id/notes` `{ text }` | A | `addOrderNote` |
| GET `/admin/requests?status=` | A | `useRequests` (support) |
| GET `/admin/price-checks?status=` | A | `useRequests` (price checks) |
| PATCH `/admin/price-checks/:id` `{ status?, assignedTo? }`, POST `/admin/price-checks/:id/notes` | A | `updateRequest('priceCheck', …)`, `addRequestNote` |
| GET `/admin/pricing`, PUT `/admin/pricing` | A | `usePricing`, `savePricing` |
| GET `/admin/alerts?limit=` | A | `useAlerts` (bell + Recent alerts) |
| POST `/admin/alerts/seen` | A | `markAlertsSeen` (sets `alertsSeenAt` on the admin) |
| GET `/admin/alert-settings`, PUT `/admin/alert-settings` | SA | `useAlertSettings`, `saveAlertSettings` |
| PATCH `/admin/requests/:id` `{ status?, assignedTo? }` | A | `updateRequest` |
| POST `/admin/requests/:id/notes` | A | `addRequestNote` |
| GET `/admin/customers?q=&status=&page=` | A | `useCustomers` |
| GET `/admin/customers/:id` | A | `useCustomer` (+ their orders and requests) |
| PATCH `/admin/customers/:id/status` `{ status }` | A | `setCustomerStatus` (blocking also deletes their sessions) |
| GET `/admin/admins` | SA | `useAdmins` |
| POST `/admin/admins` | SA | `inviteAdmin` |
| POST `/admin/admins/:id/resend-invite` | SA | `resendInvite` |
| PATCH `/admin/admins/:id` `{ role?, status? }` | SA | `updateAdmin` (can't change yourself or remove the last super admin) |
| GET `/admin/audit-logs?limit=` | SA | `useAuditLogs` |

**Lists:** `?page=1&limit=20` → `{ items, page, limit, total }`. The admin tables paginate today on the client; move filtering to the server once lists grow (orders, customers).

---

## 8. Main business flows

### 8.1 Customer places an order (`POST /orders`)

```mermaid
sequenceDiagram
  participant C as Customer
  participant W as Website
  participant A as API
  participant DB as MongoDB
  C->>W: Checkout → Submit (contact + shipping)
  W->>A: POST /orders { kind, planId | cart[{slug,qty}], contact, address }
  A->>A: validate (Zod); customer not blocked
  A->>DB: start transaction
  A->>DB: load plan / products (published only)
  A->>DB: for each item: updateOne({_id, stockQty:{$gte:qty}}, {$inc:{stockQty:-qty}})
  Note over A,DB: modifiedCount 0 → abort: "Only N × name left in stock…"
  A->>DB: counters $inc → SB-1042
  A->>DB: insert order (prices from DB, fee from settings), status pending
  A->>DB: commit
  A-->>W: 201 { orderNo, total }
  A--)C: email "We received your order" (after commit)
  W->>C: "Order submitted" → My orders
```

Rules to keep exactly as the demo does (they live in `placeOrder()` today):
- **Never trust prices from the browser.** Read `price`, `hardwareUpfront`, `kitMonthly` and `shippingFee` from the database.
- Quantity per line is 1–10; drafts and missing items fail with the same messages as the demo.
- A plan order has one item `"<plan> — Starlink kit"` at `hardwareUpfront`, plus a `monthly` block.
- Save **snapshots** (name, price) in the order, so later catalog edits don't change old orders.
- No payment: the team calls the customer (D9).

### 8.2 Admin changes an order's status (`PATCH /admin/orders/:id/status`)

```mermaid
stateDiagram-v2
  [*] --> pending: customer submits
  pending --> confirmed: admin (after phone call)
  confirmed --> completed: admin
  pending --> cancelled: admin + optional reason
  confirmed --> cancelled: admin + optional reason
  completed --> [*]
  cancelled --> [*]
```

- Only the transitions above are allowed. This is `nextStatuses()` in `opsService.js`; anything else returns 409.
- **Cancelled → restock** shop items (`$inc stockQty`) in the same transaction.
- Push `{ status, at, by: admin.name, note: reason }` to `statusHistory`, save `cancelReason`, write an audit log entry, then email the customer.
- The customer sees the new status and the cancel reason in **My orders**. The frontend already shows them, and translates the preset reasons.

### 8.3 Image upload (Cloudinary, signed)

```mermaid
sequenceDiagram
  participant AD as Admin browser
  participant A as API
  participant CL as Cloudinary
  AD->>AD: pick file → resize in browser (existing readImage)
  AD->>A: POST /admin/uploads/sign { folder: 'products' }
  A-->>AD: { signature, timestamp, apiKey, cloudName, folder }
  AD->>CL: upload file directly (signed)
  CL-->>AD: { secure_url, public_id }
  AD->>A: saveProduct({ ..., images:[{url, publicId}] })
  A->>A: accept only URLs from your Cloudinary cloud + allowed folder
```

- Files never pass through your API server (rule from plan §2).
- Restrict uploads in the signature: allowed formats `jpg,png,webp`, max 8 MB (`MAX_FILE_MB`), folder `starlinkbd/<products|stories>`.
- When an image is removed or a product deleted, call `cloudinary.uploader.destroy(publicId)` **after** the database update.
- On the website, show images through Cloudinary transforms (`/upload/f_auto,q_auto,w_800/...`).

### 8.4 Support form
`POST /support-requests` → saved as `new` → appears in **Admin → Requests**, and the sidebar badge count goes up. Optionally email the team. Use a hidden honeypot field (bots fill it) plus a rate limit.

### 8.5 Website language
- The API always returns **both** languages: `name` + `nameBn`, `settings` + `settings.bn`. The website picks one with `localize()` / `useSettings({ lang })`, so caching works for both languages.
- Order emails: save the visitor's language (`lang: 'en'|'bn'`) on the order and customer, and send emails in that language.
- Server error messages must stay **exactly** the English sentences used in the demo services. The frontend translates them with `t(err.message)`, and the Bangla dictionaries use those sentences as keys. For new messages, add the Bangla line to the right dictionary (`user/i18n/bn/*` or `admin/i18n/bn/*`).

### 8.6 New-order alerts (email + SMS to the team)
Frontend today (demo): `alertService.js` → `pushAlert()` is called inside `placeOrder`, `submitSupportRequest` and `recordPriceCheck`; the admin bell and **Admin → Alerts** read the `alerts` list.

On the server:
1. The order / request / price check is saved (inside its transaction).
2. **After** the commit, `notify.alert({ type, title, detail, href, entityId })`:
   - creates the `alerts` document (the bell picks it up);
   - reads `alertSettings`; for each enabled channel adds a `deliveries[]` entry per recipient with status `queued`.
3. A small worker sends the queued deliveries (start simple: an in-process queue with 3 retries + backoff; move to BullMQ/Redis only if volume grows):
   - **email** via the same provider as Step 10 (Resend / Brevo) — subject e.g. `New order SB-1043 · ৳ 52,500`, with a link to `APP_URL/<ADMIN_PATH>/orders/<id>`. Only send this link to the team addresses, never to customers.
   - **SMS** via a Bangladeshi gateway (e.g. SSL Wireless, BulkSMSBD or Alpha SMS — needs a registered sender ID / masking, apply early, it takes days). Keep SMS short and without links to the admin, e.g. `StarlinkBD: New order SB-1043, ৳52,500, Sylhet. Check the admin panel.`
4. Each delivery is marked `sent` or `failed` (+ error). A failure never affects the customer's order.
5. Admin → Alerts → Recent alerts shows per alert what was sent (today it shows "Will send").

Cost/abuse guards: price checks and support requests are rate-limited (so nobody can trigger hundreds of SMS); SMS is off by default for requests and price checks.

### 8.7 Customer order updates (bell + email / SMS)
Frontend today (demo): `notificationService.js` → `pushCustomerNotification()` runs in `placeOrder` (status `pending` = "Order received") and in `updateOrderStatus` (confirmed / completed / cancelled + reason). The website bell (`NotificationBell.jsx`) shows them; opening it marks them read.

On the server, in the same two places, **after** the commit:
1. Create the `notifications` document (the bell reads `GET /notifications`).
2. Email the customer (template per status; the cancel email includes the reason and the support phone). Link to `APP_URL/orders/<id>`.
3. Optional SMS for confirmed / cancelled (short, no links needed): `StarlinkBD: Your order SB-1043 is confirmed. We'll call you about delivery.`
4. Record each delivery as sent / failed; a failed email/SMS never undoes the status change.

---

## 9. Response and error format

**Success**
```json
{ "success": true, "data": { ... } }
```
Lists use `data: { items: [...], page, limit, total }`.

**Error** (thrown as `new ApiError(status, message, { code, field })`)
```json
{ "success": false, "message": "Enter a product name.", "code": "VALIDATION", "field": "name" }
```

| Status | When | `code` examples |
|---|---|---|
| 400 | Zod validation failed | `VALIDATION` (+ `field` = first failing field) |
| 401 | Not signed in / token expired | `UNAUTHENTICATED`, `TOKEN_EXPIRED` |
| 403 | Signed in but not allowed | `FORBIDDEN`, `BLOCKED`, `EMAIL_NOT_VERIFIED` |
| 404 | Not found (also for "not yours") | `NOT_FOUND` |
| 409 | Conflict | `EMAIL_TAKEN`, `SLUG_TAKEN`, `OUT_OF_STOCK`, `BAD_STATUS` |
| 423 | Admin locked | `LOCKED` (+ `retryAfterMinutes`) |
| 429 | Rate limit | `RATE_LIMITED` |
| 500 | Bug | generic message only. Log the details; never send a stack trace |

The frontend forms already read `err.field` (to highlight and focus the input), `err.code` and `err.message`. Keep these names.

---

## 10. Connecting the frontend

### 10.1 `client/src/shared/lib/api.js` (replace)

```js
// Same-origin API client. Cookies are httpOnly and sent automatically.
const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || 'Something went wrong. Please try again.');
    Object.assign(this, { status, code: body?.code, field: body?.field, data: body });
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  return fetch(BASE + path, {
    method,
    signal,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

// One refresh at a time, then retry the original request once.
let refreshing = null;
export async function api(path, opts = {}) {
  let res = await request(path, opts);
  if (res.status === 401 && !path.includes('/auth/')) {
    const refreshPath = path.startsWith('/admin') ? '/admin/auth/refresh' : '/auth/refresh';
    refreshing ??= request(refreshPath, { method: 'POST' }).finally(() => (refreshing = null));
    if ((await refreshing).ok) res = await request(path, opts);
  }
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json?.data ?? json;
}

export const fetcher = (path) => api(path); // for SWR
```

### 10.2 Read hooks: from the demo store to SWR

Today: `useProducts()` reads the browser demo database. After:

```js
import useSWR, { mutate } from 'swr';
import { fetcher, api } from '@/shared/lib/api';

export function useProducts({ all = false, lang } = {}) {
  const { data, error, isLoading } = useSWR(all ? '/admin/products' : '/products', fetcher);
  const products = useMemo(() => (data ?? []).map((p) => enrich(p, lang)), [data, lang]);
  return { products, ready: !isLoading, error };
}

export async function saveProduct(input) {
  const saved = input.id
    ? await api(`/admin/products/${input.id}`, { method: 'PUT', body: input })
    : await api('/admin/products', { method: 'POST', body: input });
  mutate((key) => typeof key === 'string' && key.includes('/products')); // refresh lists
  return saved;
}
```

- Keep the **same return shape** (`{ products, ready }`), so no component changes.
- Keep the `ready` flag: screens already show skeletons until it is true.
- Add an `error` value and show the existing error states.

### 10.3 Swap order (one service at a time, test after each)
1. `contentService` read hooks (Step 4)
2. `adminAuthService` (Step 5): `AdminGuard` keeps working because it calls `me()`
3. `contentService` writes + `ImageUploader` (Step 6)
4. `authService` (Step 7)
5. `opsService` website parts: `placeOrder`, `submitSupportRequest`, `useMyOrders`, `useMyOrder` (Step 8)
6. `opsService` admin parts (Step 9)

### 10.4 The cart
- The cart stays in `localStorage` (`cartStore.js`); syncing it to the server is in Phase 5.
- Load line details with `GET /products?slugs=…` instead of the synchronous `getPublishedProduct()`. Drop lines whose product disappeared, and show the existing "no longer available" message.

### 10.5 Optional later: server rendering for SEO
- The shop and product pages render in the browser today. For Google, fetch `/products` and `/products/:slug` in **server components**, using `API_ORIGIN` directly with `cache` / `revalidate`, and keep the client hooks for live updates.
- Do this after everything works; it isn't required for launch.

---

## 11. Security checklist

**Transport and headers**
- [x] HTTPS only in production; `Secure` cookies (`secure: isProd`); HSTS from helmet (API) and next.config (pages); https `APP_URL` is required in production
- [ ] The front proxy (Nginx/host) **sets** `X-Forwarded-For`; `TRUST_PROXY` matches the hops (Step 2 note), so rate limits see the real visitor IP. *(deploy time: the Nginx config in deploy.md D4 overwrites it with `$remote_addr`; keep `TRUST_PROXY=loopback`)*
- [x] helmet defaults; `x-powered-by` off (Express and Next.js); JSON body limit 100 kb
- [x] CORS: not needed with the same-domain rewrite. If you ever expose the API on another origin, allow only `CLIENT_URL` with `credentials: true`.

**Auth**
- [x] Passwords hashed with argon2id; never logged; never returned
- [x] OTPs (HMAC with `OTP_SECRET`) and refresh/invite tokens (sha256) are stored **hashed** and expire (OTP 10 min, reset 15 min, invite 72 h)
- [x] Rate limits (as built, `middlewares/rateLimiter.js`):
  - login: 10 failed tries per 15 min per IP + email (the account itself locks after 5);
  - code emails: 8 per hour per IP + email, and one per 60 s per email;
  - code checks: 30 per 15 min; each code locks after 5 wrong tries;
  - forms and orders: 10 per hour per IP;
  - global API: 3000 per 15 min per IP (300 blocked normal admin use and visitors sharing a mobile carrier IP).
  - In-memory store: fine for one API process. With several, use a shared store (Redis / Mongo).
- [x] Admin lockout: 5 failures → 15 min (`MAX_LOGIN_ATTEMPTS`, `LOCK_MINUTES`)
- [x] Generic errors for login and forgot password (no account enumeration)
- [x] Refresh token rotation + reuse detection; "sign out all devices"; password change/reset deletes other sessions
- [x] Blocked customers and disabled admins are rejected on **every** request

**Authorization**
- [x] Every `/admin/*` route uses `requireAdmin`; super-admin routes also use `authorize('super_admin')`
- [x] Customer routes only ever query `{ customer: req.user.id }` (no IDOR: other people's orders return 404)
- [x] Mass assignment: build documents from **whitelisted** fields only (Zod `.strict()` schemas). Never `Model.create(req.body)`.

**Input and data**
- [x] Zod on every body, query and params; the same limits as the frontend (name 80, message 1000, …)
- [x] Own `sanitize` middleware (express-mongo-sanitize doesn't support Express 5) rejects keys with `$` or `.`; Mongoose `sanitizeFilter`; `query parser: simple` instead of `hpp`
- [x] Content is plain text. The frontend renders it with React (escaped). Never store HTML from admins.
- [x] Story/product links: only `/…` or `https://…` (already checked in `saveStory`)
- [x] Upload signatures limited to folder and formats (size: the Cloudinary upload preset, deploy.md Phase F); only image URLs from your own Cloudinary cloud are accepted; deletes only inside the server's own folder

**Secrets and operations**
- [x] `.env` is never committed (`.gitignore`); production secrets live in the host's secret manager
- [x] `ADMIN_PATH` stays server-only (never `NEXT_PUBLIC_`); invite emails go only to trusted people
- [x] Logs (pino) without passwords, codes, tokens or full cookies (codes appear only when `SMTP_HOST` is empty, which production refuses)
- [x] `npm audit` clean (0 / 0); backup + restore scripts; Sentry hook. *(deploy time: Atlas backups, nightly mongodump, the Sentry DSN)*

---

## 12. Environment variables

**`server/.env`** (update `.env.example` with the same keys and fake values)

```bash
NODE_ENV=development
PORT=5000
HOST=                                  # production behind Nginx: 127.0.0.1
MONGO_URI=mongodb://127.0.0.1:27017/starlinkbd?replicaSet=rs0
MONGO_DB=                              # optional override, e.g. starlinkbd_test (npm run dev:test sets it)
APP_URL=http://localhost:3000          # used in email links; https:// required in production
ADMIN_PATH=<same value as client/.env.local>  # for invite links; never public; required in production

JWT_ACCESS_SECRET=<64+ random chars>   # refresh tokens are random values, no second secret needed
OTP_SECRET=<32+ random chars>          # pepper for hashing codes
ADMIN_LOGIN_OTP=true

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=starlinkbd           # tests: starlinkbd-test (a server deletes only inside its own folder)
SENTRY_DSN=                            # error monitoring; empty = off

SMTP_HOST=smtp.gmail.com               # empty in dev = emails printed in the log
SMTP_PORT=465                          # 465 → SMTP_SECURE=true · 587 → SMTP_SECURE=false
SMTP_SECURE=true
SMTP_USER=you@yourdomain.com
SMTP_PASS=<app password / SMTP key>
MAIL_FROM="StarlinkBD <no-reply@yourdomain.com>"
MAIL_REPLY_TO=support@yourdomain.com

SEED_ADMIN_NAME=Super Admin
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=                    # 10+ chars, letters and numbers; remove after seeding

SMS_PROVIDER=                          # e.g. sslwireless | bulksmsbd (Step 10)
SMS_API_KEY=
SMS_SENDER_ID=                         # registered sender ID / masking name
```

To generate secrets, run `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.

**`client/.env.local`**: keep `ADMIN_PATH`, and add `API_ORIGIN=http://localhost:5000` (server-only, used by the rewrite).

---

## 13. Testing

**Automated (server):** `vitest` + `supertest` + `mongodb-memory-server` (replica set mode, for transactions). Write tests for the parts that must never break:

- [x] Register → verify → login → me → logout; a wrong code 5 times locks the code
- [x] Admin login + OTP; lockout after 5 wrong passwords; a disabled admin is rejected
- [x] A customer can't call any `/admin/*` route (401/403); an admin cookie doesn't work on customer routes
- [x] `POST /orders`: prices come from the database even if the body sends prices; out of stock → 409; two parallel orders for the last item → only one succeeds
- [x] Status flow: illegal transitions → 409; cancel restocks items
- [x] A customer can't read another customer's order (404)
- [x] Step 12: production env refuses http `APP_URL`, a missing `ADMIN_PATH` and `*_test` databases; health is 503 without MongoDB; a test server can't delete live photos; restore refuses non-test targets (`tests/hardening.test.js`)

**Manual (after each step), in English and Bangla, desktop and phone:**
- [x] Website: home, shop, product, cart, start → checkout → submit, my orders, support form, register/verify/sign in/forgot
- [x] Admin: login + code, dashboard numbers, products CRUD with images, categories, plans, stories, settings (both language tabs), orders confirm/cancel, requests, customers block, admins invite → accept, my account, sign out

---

## 14. Demo code to delete at the end ✅ (deleted 2026-12-07)

After every service calls the API (Step 11):

| File | What it is |
|---|---|
| `client/src/shared/services/demoDb.js` | browser database |
| `client/src/shared/data/opsSeed.js` | fake customers/orders |
| `client/src/shared/data/demoProducts.js` + its uses in `seed.js` / `demoDb.js` | the 120 demo shop products |
| `useAlertsSeen` / `markAlertsSeen` localStorage marker in `alertService.js` | replaced by `alertsSeenAt` on the admin |
| `client/src/shared/lib/demoOtp.js` | fake codes (move `OTP_LENGTH`/`RESEND_SECONDS` to a small constants file first) |
| `client/src/shared/components/DemoCodeNotice.jsx` | the yellow "Demo mode" code box, plus every place that renders it |
| `DEMO_ADMIN` + "Fill in demo login" in `adminAuthService.js` / `LoginForm.jsx` | demo login button |
| "Reset demo content" card in `SettingsForm.jsx` + `resetContent()` | demo reset |
| `client/src/shared/data/seed.js` | keep only if the server seed imports it; otherwise move it to `server/src/seed/content.js` |
| `localStorage` keys `sb_demo_*` | add a one-time cleanup (`localStorage.removeItem`) on app start |

Keep: `sb_lang`, `sb_admin_lang` (language choice) and the cart (`localStorage`).
