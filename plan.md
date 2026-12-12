# StarlinkBD — Project Plan

The roadmap for the whole project. Update the checkboxes as work is finished, and add decisions to [§9](#9-decisions-log) when they are made.
Design reference for the user site: [reference.md](reference.md).

**Status (2026-12-01):** Phases 0–3 are done — the whole frontend (user website + full admin panel) runs on demo data. Next up: **Phase 4, the backend**.

---

## 1. Goal

One website on one domain with two sides:

| Side | URL | Who | Purpose |
|---|---|---|---|
| **User website** | `https://<domain>/` | Customers | See plans, shop products, read stories, request support, order |
| **Admin panel** | `https://<domain>/<ADMIN_PATH>/` | Staff | Manage everything the user website shows, and handle orders and requests |

**Core rule:** every piece of content on the user site (products, plans, stories, contact info) comes from data the admin can create, edit, hide and delete. Nothing that changes often is hard-coded.

---

## 2. Tech stack & non-negotiable rules

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router) + Tailwind CSS 4, JavaScript: website in `website/`, admin dashboard in `admin/` (two apps, since 2026-12-12) |
| Backend | Node.js + Express, in `backend/` |
| Database | MongoDB + Mongoose |
| Auth | JWT in **httpOnly cookies** (access 15 min + refresh 7 days), role-based |
| Uploads | Cloud storage (Cloudinary or S3; see §9). Never store files on the API server |
| Email | Transactional email provider for OTP codes (see §9) |

**Rules (apply everywhere):**
1. **Secret admin path.** The admin lives only at `/<ADMIN_PATH>` (env var, server-only). Direct `/admin` returns 404. Never hard-code `/admin` in links. Use `useAdminHref()`. Never expose `ADMIN_PATH` via `NEXT_PUBLIC_*`.
2. **The backend is the real security.** Every `/api/v1/admin/*` route checks a valid session **and** `role` = admin. The secret path and frontend redirects are only extra layers.
3. **Separate code.** `src/user/` and `src/admin/` never import from each other. Shared code lives in `src/shared/`.
4. **Service layer.** Components never call `fetch` or `localStorage` directly. They call a service (e.g. `authService`, `productService`). Today services use mock or demo data; later only the service body changes to an API call.
5. **Responsive & accessible.** Mobile-first, no horizontal scroll at 390px, keyboard usable, visible focus, labels on every input.
6. **Validate twice.** On the client (good UX) and again on the server with Zod (real protection). Prices are always calculated on the server.

---

## 3. What is done — Phase 0 (user website frontend) ✅

- [x] Project structure: `client/` (Next.js) + `backend/` (skeleton only) — since 2026-12-12: `website/` + `admin/` + `backend/`
- [x] Secret admin path (`/admin` → 404). Since 2026-12-12: the admin app uses `basePath: /<ADMIN_PATH>` and the website forwards that path to it (rewrites in `website/next.config.mjs`)
- [x] Home: hero (night photo + address form), Plans, Stories (viewer), Support (form)
- [x] Floating glass header: Shop · Plans · Stories · Support, cart icon, Sign in / user menu
- [x] Auth pages: Sign in, Register, **Verify email (OTP)**, **Forgot password (email → OTP → new password)**, Profile
- [x] Shop: product grid (filter + sort), product detail, **cart** (drawer + `/cart`), checkout gate (sign-in required)
- [x] Demo services: `authService.js` (demo auth + OTP), `cartStore.js` (browser cart)

**Still open on the user side** (done in later phases):
- [ ] Checkout page (address, installation, payment) → Phase 5
- [x] Profile: my orders (done in Phase 3)
- [ ] Profile: my support requests → Phase 5
- [ ] Support form, coverage form and stories/plans/products read from the API → Phase 4

---

## 4. Admin panel — features

### 4.1 Authentication (no public registration)
Admins are **never** created from a public form. The first super admin comes from a seed script; other admins are invited by a super admin.

| Page | Route (under `/<ADMIN_PATH>`) | Notes |
|---|---|---|
| Login | `/login` | Email + password. Generic error ("Invalid email or password"). Rate-limited. |
| Login OTP (2-step) | `/login/verify` | 6-digit code emailed after the correct password. Can be turned off per environment. |
| Forgot password | `/forgot-password` | Email → OTP → new password (same UX as the user side) |
| Accept invite | `/invite/[token]` | Invited admin sets name + password |
| My account | `/account` | Change name, password; sign out of all devices |

### 4.2 Panel modules

| Module | Route | What the admin can do | Feeds user site |
|---|---|---|---|
| **Dashboard** | `/` | KPI cards (orders today, revenue this month, new customers, open requests, low stock), recent orders, open requests, sales chart | — |
| **Products** | `/products`, `/products/new`, `/products/[id]` | List (search, filter by category/status, sort), create, edit, duplicate, hide/publish, delete. Fields: name, slug (auto), category, short description, highlights, price, stock qty / in-stock, featured, **images (upload, reorder, set cover)**, status | `/shop`, `/shop/[slug]` |
| **Categories** | `/categories` | Create, rename, reorder, delete (blocked if products use it) | Shop filter chips |
| **Plans** | `/plans` | Create, edit, reorder, hide. Fields: title, description, price or "Contact us", billing period, button type (Order / Get a quote), feature list, "most popular" flag | Home → Plans |
| **Stories** | `/stories` | Upload several photos per story (9:16), title, caption, optional link, publish / hide, reorder | Home → Stories |
| **Orders** | `/orders`, `/orders/[id]` | Handled by phone. List (filter by status, search), detail, Call customer, change status (pending → confirmed → completed, or cancelled with an optional reason the customer sees), internal notes, history. No delivery tracking or payment management | Profile → My orders |
| **Requests** | `/requests` | Tabs: **Support requests** (support form) and **Coverage checks** (hero address form). Status (new / in progress / resolved), assign to admin, notes | — |
| **Customers** | `/customers`, `/customers/[id]` | List, search, view profile + orders + requests, block / unblock | — |
| **Site settings** | `/settings` | Contact phone/WhatsApp, email, office address, support hours, hero title/subtitle, footer legal text | Header/footer, Support section, Hero |
| **Admins** *(super admin only)* | `/admins` | Invite, change role, deactivate. Activity log | — |

### 4.3 Roles

| Role | Can do |
|---|---|
| `super_admin` | Everything, including managing admins and settings |
| `admin` | All content, orders, requests, customers. No admin management |

(More granular roles can be added later if the team grows.)

### 4.4 Admin UI rules
- Layout: sidebar (fixed on desktop, drawer on mobile) + topbar (page title, admin menu).
- Every list has a search box, filters, pagination, an empty state, a loading skeleton and an error state.
- Every form has inline validation, a **Save** button with a loading state, an "unsaved changes" warning, and a success toast.
- Destructive actions (delete, cancel order) need a confirmation dialog.
- Tables become cards on mobile.
- Theme: **light** (better for long data work) with the same gold accent and font as the user site. See §9.

---

## 5. Data model (MongoDB)

| Collection | Key fields |
|---|---|
| `users` | name, email (unique), phone, passwordHash, **role** (`user` / `admin` / `super_admin`), emailVerified, status (active/blocked), lastLoginAt |
| `otps` | email, purpose (`verify_email` / `reset_password` / `admin_login`), codeHash, expiresAt (TTL index), attempts |
| `sessions` | user, refreshTokenHash, userAgent, ip, expiresAt (lets us "sign out all devices") |
| `categories` | name, slug, sortOrder |
| `products` | name, slug (unique), category, description, highlights[], price, stockQty, inStock, featured, images[{url, publicId, alt}], status (`draft` / `published`), sortOrder |
| `plans` | title, description, price (number or null), priceLabel, billingPeriod, ctaType (`order` / `quote`), features[], popular, status, sortOrder |
| `stories` | title, caption, images[{url, publicId}], link, status, sortOrder |
| `orders` | orderNo, user, items[{product, name, price (snapshot), qty}], subtotal, deliveryFee, installationFee, total, shippingAddress, phone, installation, status (pending / confirmed / completed / cancelled), cancelReason, statusHistory[{status, by, at, note}], notes |
| `supportRequests` | name, phone, location, plan, message, user (optional), status, assignedTo, notes[] |
| `coverageRequests` | address, user (optional), contact, status, notes[] |
| `settings` | single document: contact info, hours, hero texts, footer text |
| `auditLogs` | admin, action, entity, entityId, changes, at |

All collections have `createdAt` / `updatedAt` timestamps.

---

## 6. API outline (`/api/v1`)

**Public / user**
```
POST /auth/register · /auth/verify · /auth/verify/resend · /auth/login · /auth/logout · /auth/refresh
GET  /auth/me
POST /auth/password/forgot · /auth/password/verify · /auth/password/reset
GET  /products?category=&sort=   GET /products/:slug   GET /categories
GET  /plans   GET /stories   GET /settings/public
POST /support-requests   POST /coverage-requests
POST /orders (auth)   GET /orders/mine (auth)
```

**Admin** (all require an admin session; guarded by `auth` + `authorize('admin','super_admin')`)
```
POST /admin/auth/login · /admin/auth/login/verify · /admin/auth/logout
POST /admin/auth/password/forgot · /admin/auth/password/verify · /admin/auth/password/reset
GET  /admin/dashboard/stats
CRUD /admin/products · /admin/categories · /admin/plans · /admin/stories
POST /admin/uploads (signed upload)
GET/PATCH /admin/orders(/:id)          PATCH /admin/orders/:id/status
GET/PATCH /admin/support-requests(/:id) · /admin/coverage-requests(/:id)
GET/PATCH /admin/customers(/:id)
GET/PUT  /admin/settings
CRUD /admin/admins (super_admin)       GET /admin/audit-logs (super_admin)
```

---

## 7. Phases

Work moves top to bottom. Each phase ends with: lint + build pass, browser test on desktop and mobile, commit.

### Phase 1: Admin frontend foundation ✅
- [x] Admin theme (light, gold accent), shared admin UI kit: Button, Input, Select, Textarea, Table→Cards, Modal/Confirm, Toast, Badge, EmptyState, Skeleton, Pagination (reference page: `/<ADMIN_PATH>/ui-kit`)
- [x] Responsive shell: sidebar with all modules from §4.2, topbar with admin menu
- [x] `adminAuthService` (demo, same pattern as `authService`) + `useAdminAuth`
- [x] Pages: Login, Login OTP, Forgot password (email → OTP → new password)
- [x] Panel guard: signed-out admin → admin login (inside the secret path); role gate for super-admin pages
- [x] Placeholder page for every module, labelled with the phase it is built in
- [x] Shared auth pieces moved to `src/shared/` (OTP input, resend timer, demo codes, validation)

### Phase 2: Content management (demo data layer) ✅
- [x] `src/shared/services/contentService.js` (read hooks + admin save/delete) over a demo browser database (`demoDb.js`, seeded from `src/shared/data/seed.js`). **Admin edits show up on the user site immediately**, including other open tabs
- [x] User site reads everything through the service: hero text, plans, stories, contact details, footer, shop, product pages, cart prices
- [x] Products: list (search, category/status filters, sort, pagination), create/edit form (auto URL, key features, up to 8 images with cover + reorder, price, stock, featured, publish/draft), delete, unsaved-changes guard
- [x] Categories: add, rename, reorder, delete (blocked while products use it)
- [x] Plans: add/edit with live preview, price or “Contact us”, features, most popular, reorder, hide
- [x] Stories: **several photos per story** (up to 10, 9:16, reorder; shown as slides with one progress bar per photo), title, caption, safe link, publish/hide, reorder. No tag, dates or color picker (removed on request); stories without photos get an automatic gradient
- [x] Site settings: contact details, hero text, footer text, **reset demo content**
- [x] Images are resized in the browser before saving (demo). Phase 4 replaces this with real uploads

### Phase 3: Operations screens (demo data) ✅
- [x] `src/shared/services/opsService.js` (orders, requests, customers, admins, activity log, dashboard numbers); demo database v2 with sample operations data generated relative to today (`src/shared/data/opsSeed.js`)
- [x] Dashboard: orders today, revenue this month (vs same days last month), new customers, open requests, 14-day revenue chart (hover + screen-reader table), low stock, recent orders, open requests; sidebar count badges
- [x] Orders: status tabs with counts, search, pagination; detail with items/totals, customer, **handled by phone**: Call customer button, status pending → confirmed → completed with a simple **Yes / No** (no delivery tracking, no payment management); **cancel with an optional reason** (preset + details) that the customer sees; cancelling restocks items; history, internal notes
- [x] Website **My orders** (2026-12-03): `/orders` list with tabs All · Pending · Confirmed · Completed · Cancelled (with counts); `/orders/[id]` details (progress Order received → Confirmed → Completed with dates, or cancel reason; items, plan monthly fees, summary, shipping address, contact, help). Customers only see their own orders. Links: account menu, profile card (latest 3 + View all), checkout success
- [x] Requests: support requests + coverage checks, status, assign to admin, internal notes. **The website’s support form and “Get started” box now create these**
- [x] Customers: list, filters, detail (orders, requests), block/unblock — **registration/verification create customers; blocked customers can’t sign in**
- [x] Admins (super admin): invite → accept-invite page (`/<ADMIN_PATH>/invite/[token]`) → sign in; change role, deactivate/reactivate, cancel invite; can’t change yourself; always ≥ 1 active super admin; activity log
- [x] My account: change name, change password (checks current password)
- [x] Admin sign-in now reads admin accounts from the data: deactivated admins lose access immediately

### Home page redesign + "Start" setup flow ✅ (2026-12-03)
- [x] First screen = 2 cards (reference image): **top** card keeps the original hero background (title/subtitle from Site settings, “TO OFFICIALLY SET UP STARLINK THROUGH US,” + **Start** → setup for Home); **bottom** card “Wherever you are” with **Select ›** → setup for Wherever you are. (The “✓ Selected” badge was removed on request.)
- [x] Header: logo · **Shop** · **Sign in** / account. Cart icon only when the cart has items
- [x] **Order flow** (reference screens “Order Residential” + “Checkout”, 2026-12-03): **/start** = order page (delivery + ID notes, plan tabs from Admin → Plans with service price, upfront hardware cost and monthly kit fee, **Total Due Today**, Checkout, FAQ) → **/start/checkout** = Checkout (**Contact Information + Shipping Address**, Order Summary, **Submit**; **no payment section**). Guests sign in at Submit and come back with everything kept
- [x] The **cart uses the same checkout** (/cart → /checkout). Both create a **Pending order** via `placeOrder()` (prices, shipping fee and stock worked out from the catalog, not the browser) → Admin → Orders + website My orders; the team calls to confirm
- [x] Admin: plans have **upfront hardware cost** + **monthly kit fee**; Site settings → **Orders**: shipping & handling fee, delivery days; order page shows the plan's monthly fees and the full shipping address
- [x] Home “Choose a plan” → **Order** opens /start with that plan selected

### Admin ↔ website review ✅ (2026-12-03) — verdict: OK
- [x] Every website feature is managed in the admin: home cards (title, subtitle, setup line, second card), plans (incl. hardware cost + kit fee), stories, products, categories, contact details, footer, shipping fee, delivery days, **FAQ (editable list, `{days}` placeholder)**
- [x] Every website action reaches the admin: support form → Requests; registration → Customers; plan + cart checkout → Orders (with **Plan / Shop** label); admin status changes → customer My orders
- [x] Home first screen simplified: question buttons, checklist strip and Explore cue removed; one clean sans font everywhere (Barlow, semi-bold tight headings, wide-tracked uppercase labels) — serif font removed. The old checklist/questions data stays stored but is no longer shown or edited
- [x] Home first screen: classic style (serif headline, gold details) + animations — satellite train, shooting stars, orbit rings, dish signal waves, word-by-word headline with gold shimmer, mouse parallax, card spotlight; all off with reduced motion (`HeroSky.jsx`, `heroSky.module.css`)
- [x] Two languages (English / বাংলা): globe button left of Sign in / profile on the website and in the admin top bar (+ sign-in pages). Website and admin remember their own choice (localStorage `sb_lang`, `sb_admin_lang`). UI text via `t('English text')` + per-area dictionaries in `user/i18n/bn/*`, `admin/i18n/bn/*`, `shared/i18n/bn.js`. Admin content has optional Bangla fields (`nameBn`, `titleBn`, `settings.bn` …) — empty = English shown. Phase 4: store the same `*Bn` fields in MongoDB
- [x] Home first screen redesigned like the reference: night background, big headline left, Home + Wherever you are cards right, 3 question buttons (answer popup), checklist strip — headline, checklist and questions editable in Site settings
- [x] Section headings (Plans, Stories, Support, Shop) and the order page notes (information, bold important notes, service area) are editable in Site settings — no fixed website text left except the checkout's legal line
- [x] Removed **Coverage checks** from the admin (the website stopped sending them when the address box was removed)
- [x] (2026-12-05) Home card: **address → Get Started → /pricing** (sign-in first). Admin **Setup pricing** (kit, installation, travel inside/outside the main area, note EN/BN, live preview). Each check is saved as a lead in **Requests → Price checks** (status new / contacted / closed, assign, notes)
- [x] (2026-12-05) **Alerts**: topbar bell (new orders, support requests, price checks; unread per admin) + **Admin → Alerts** (super admin): email/SMS recipients and which events send what. Email/SMS sending = backend Step 10 (backend.md §8.6)
- [x] (2026-12-05) Shop pagination (12 per page) + 120 demo products (`demoProducts.js`, remove before launch); product cards have **Add** + **Buy**
- [x] Automated review: 38/38 checks passed, no console errors, all admin pages fit on phones

### Phase 4: Backend (Express + MongoDB)
> **Step-by-step guide, models, API list and flows: [backend.md](backend.md).** Suggested: Cloudinary (D7), Resend/Brevo + Mailpit for dev (D8), separate `customers` and `admins` collections, API on the same domain via a Next.js rewrite.
- [ ] Server setup: security middleware (helmet, CORS, rate limit, mongo-sanitize, hpp), error handler, Zod validation, logger
- [ ] Models from §5, seed script for the first super admin
- [ ] Auth: user register/verify/login/forgot, admin login (+ OTP), refresh tokens, logout-all
- [ ] Email sending for OTP codes
- [ ] Uploads (signed uploads to cloud storage)
- [ ] CRUD APIs for content, orders, requests, customers, settings, audit log
- [ ] Swap every frontend demo service for real API calls (only service files change)
- [ ] Remove all demo-only code (`DemoCodeNotice`, demo stores)

### Phase 5: Checkout & orders
- [x] Checkout page: contact + shipping address, shipping fee → order is created as **Pending**; the team calls the customer to confirm (done 2026-12-03, see “Order flow”)
- [ ] No online payment and no payment tracking (D9)
- [ ] Order emails (placed, confirmed, cancelled)
- [ ] User profile: My support requests (My orders is done)
- [ ] Sync cart to server for signed-in users

### Phase 6: Launch
> **Full setup, deployment and launch guide: [deploy.md](deploy.md).**
- [ ] Security review (OWASP checklist, rate limits, headers, CSP), dependency audit
- [ ] Performance (images, caching), SEO (metadata, sitemap; admin stays `noindex`)
- [ ] Error monitoring + uptime check, database backups
- [ ] Production env vars, deploy frontend + backend, custom domain + HTTPS
- [ ] Final legal text in footer (trademark / authorization statement)

---

## 8. Folder plan (target)

```
website/src/                       the website (Next.js, port 3000)
├── app/  (user)/ (auth)/          website routes
├── user/         components/  auth/  cart/  config/  assets/
└── shared/       components/  lib/  services/  utils/  i18n/  (website copy)

admin/src/                         the admin dashboard (Next.js, port 3001)
├── app/                           served ONLY at /<ADMIN_PATH> (basePath); the website forwards it
│   ├── (auth)/   login/  forgot-password/  invite/[token]/
│   └── (panel)/  page.js  products/  categories/  plans/  stories/  orders/
│                 requests/  customers/  settings/  admins/  account/ …
├── admin/        components/ (ui/, layout/, <module>/)  auth/  config/  context/  i18n/
└── shared/       components/  lib/  services/  utils/  i18n/  (admin copy)

backend/src/                (full guide: backend/README.md)
├── server.js  app.js  routes/  models/
├── config/  middlewares/  services/  utils/  seed/  scripts/
└── modules/  auth/ admin-auth/ admins/ customers/ categories/ products/ plans/ stories/
              settings/ pricing/ orders/ requests/ notifications/ alerts/ dashboard/
              audit/ uploads/ health/   (each: routes · controller · service · validation · model)
```

---

## 9. Decisions log

| # | Decision | Status |
|---|---|---|
| D1 | One Next.js app; admin and user code in separate folders | ✅ Decided |
| D2 | Admin only at secret path `/<ADMIN_PATH>`; `/admin` → 404 | ✅ Decided |
| D3 | Frontend first with demo services, backend after (Phase 4) | ✅ Decided |
| D4 | No public admin registration; seed + invite only | ✅ Decided |
| D5 | Admin theme: light content area, dark navy sidebar, gold accent | ✅ Decided (Phase 1) |
| D6 | Admin login with email OTP as 2nd step (`ADMIN_LOGIN_OTP` in `admin/config/adminConfig.js`) | ✅ Decided (Phase 1) |
| D7 | Image storage: Cloudinary vs S3 | ⏳ Suggested: Cloudinary (see backend.md §2) |
| D8 | Email provider for OTP / order emails | ⏳ Suggested: Resend or Brevo; Mailpit locally (see backend.md §2) |
| D9 | Payment & delivery are arranged **by phone**; the system does not track payment or delivery steps | ✅ Decided (2026-12-01) |
| D10 | Hosting for frontend + backend + MongoDB | ⏳ Suggested: one Singapore VPS (Nginx + PM2) + MongoDB Atlas + Cloudflare; client owns all accounts — see [deploy.md](deploy.md) |
| D11 | Bangla language version of the user site | ⏳ Later |
| D12 | Home "Get Started": address → plan screen (/start), address pre-fills checkout. The setup-price feature (/pricing page, price-check leads, Admin → Setup pricing, their APIs) was removed; old records stay in the database, unused | ✅ Decided (2026-12-12) |
