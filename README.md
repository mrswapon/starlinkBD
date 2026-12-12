# starlinkBD

Three separate parts, each in its own folder:

| Folder | What it is | Runs on (dev) |
|---|---|---|
| [`website/`](website/) | The public website (Next.js): home, shop, plans, sign-in, cart, My orders | http://localhost:3000 |
| [`admin/`](admin/) | The admin dashboard (Next.js) — only at the secret address `/<ADMIN_PATH>` | opened through the website: http://localhost:3000/<ADMIN_PATH> |
| [`backend/`](backend/) | The API (Express + MongoDB) used by both — see [backend/README.md](backend/README.md) | http://localhost:5000/api/v1 |

## Run everything

```bash
npm install                 # once, in this folder (starts the three together)
npm run dev                 # website :3000 + admin :3001 + API :5000
```

Or one part at a time: `npm run dev:web`, `npm run dev:admin`, `npm run dev:api`.

## How the pieces connect

- The browser only ever talks to the **website** address. The website forwards
  `/api/v1/*` to the backend and `/<ADMIN_PATH>/*` to the admin app
  (`website/next.config.mjs`), so cookies stay on one domain and the admin address stays secret.
  `/admin` is always 404.
- `ADMIN_PATH` must be the **same** in `website/.env.local`, `admin/.env.local` and `backend/.env`.
- The website and the admin each keep their own copy of the small shared code in `src/shared/`
  (language switch, logo, API helper). Change it in both places when needed.

Other commands: `npm test` (backend tests), `npm run lint`, `npm run build`.
Plans and decisions: [plan.md](plan.md), [backend.md](backend.md), [deploy.md](deploy.md).
