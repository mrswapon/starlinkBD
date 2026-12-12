# StarlinkBD — Setup, Integration & Deployment Guide

The complete path from "domain only" to a live client website: what to buy, who owns which account, the order of work, the server setup, deployment, launch and handover.

> **Read with:** [backend.md](backend.md) (how to build the API, Steps 3–12) and [plan.md](plan.md) (phases and decisions).
> **Today (2026-12-07):** the website, admin and API are finished and tested (backend.md Steps 1–12): MongoDB Atlas, Gmail SMTP and Cloudinary are connected; SMS waits for a provider. Nothing is hosted yet; the client has a domain only. **Next: Phase C** (buy and secure the server).

---

## Contents

1. [Recommended setup (the final picture)](#1-recommended-setup)
2. [What to buy, and what it costs](#2-what-to-buy-and-what-it-costs)
3. [Accounts: the client owns them](#3-accounts-the-client-owns-them)
4. [The whole roadmap, in order](#4-the-whole-roadmap-in-order) ← **start here**
5. [Phase A: free accounts for development](#phase-a--free-accounts-for-development)
6. [Phase B: build and integrate the API (local)](#phase-b--build-and-integrate-the-api-local)
7. [Phase C: buy and secure the server](#phase-c--buy-and-secure-the-server)
8. [Phase D: first deployment](#phase-d--first-deployment)
9. [Phase E: automatic deploys (GitHub Actions)](#phase-e--automatic-deploys-github-actions)
10. [Phase F: production services](#phase-f--production-services)
11. [Phase G: launch checklist](#phase-g--launch-checklist)
12. [Phase H: handover and maintenance](#phase-h--handover-and-maintenance)
13. [Troubleshooting](#troubleshooting)

---

## 1. Recommended setup

```mermaid
flowchart LR
  V[Visitor / Admin] --> CF[Cloudflare<br/>DNS · HTTPS · CDN · WAF]
  CF --> NG[Nginx on VPS<br/>Singapore]
  NG -->|/api/*| API[Express API<br/>127.0.0.1:5000<br/>PM2]
  NG -->|everything else| WEB[Next.js<br/>127.0.0.1:3000<br/>PM2]
  API --> DB[(MongoDB Atlas<br/>Singapore)]
  API --> MAIL[Brevo / Resend<br/>email]
  API -.signs uploads.-> IMG[Cloudinary<br/>images]
  V -.direct upload / images.-> IMG
```

**Why this setup** (best value and simplest for one client site in Bangladesh):

| Choice | Reason |
|---|---|
| **One VPS in Singapore** | Closest data centre to Bangladesh (fast). The website, admin and API all run on one machine at a predictable price. Matches how the code was built: one domain, the admin at the secret path. |
| **Nginx** in front | HTTPS, gzip, routes `/api/` straight to Express (so the visitor's real IP reaches the rate limits), and everything else to Next.js. |
| **PM2** | Keeps Node apps running, restarts them on crash or reboot, and allows zero-downtime reloads. Simpler than Docker for a one-person team. |
| **MongoDB Atlas** (managed) | No database server to look after; automatic backups on paid tiers; only the VPS IP may connect. |
| **Cloudflare** (free) | DNS, free HTTPS, caching of images and static files, DDoS protection, firewall rules for the admin login. |
| **Cloudinary** | Image uploads and resizing without storing files on the server. |
| **Brevo or Resend** | Login codes and order emails that land in the inbox, not spam. |

**Not recommended:**
- **Shared/cPanel hosting** can't run Next.js and Node properly.
- **Vercel's free plan** doesn't allow commercial sites, and you'd still need a second host for the API.

---

## 2. What to buy, and what it costs

**Prices are approximate (late 2026). Check them before buying.**

| Item | During development | At launch (production) |
|---|---|---|
| Domain | ✅ already owned | renew yearly |
| Cloudflare | Free | Free |
| VPS (2 vCPU, 4 GB RAM, 40+ GB SSD, Singapore): **Hetzner Cloud**, **DigitalOcean**, **Vultr** or **AWS Lightsail** | — not needed yet | **≈ $8–24 / month** |
| MongoDB Atlas | Free (M0, 512 MB) | **Flex tier ≈ $8–30 / month** (includes backups). Upgrade to M10 (≈ $60) only if the shop gets big. |
| Cloudinary | Free | Free (25 credits/month is plenty at the start) |
| Email (Brevo / Resend) | Free | Free tier at the start (300/day or 3,000/month); paid only with high volume |
| Off-site backup storage (Backblaze B2 or Cloudflare R2) | — | ≈ $0–1 / month |
| Monitoring (UptimeRobot / Better Stack, Sentry) | Free | Free tiers |
| **Total** | **$0** | **≈ $16–55 / month** |

**Buy only the VPS (and the paid Atlas tier) when you reach Phase C.** Everything before that is free.

---

## 3. Accounts: the client owns them

This is a client website, so **every account should be in the client's name and paid with the client's card**. You are added as a team member or admin. That way:
- the client can't lose their site if you stop working together;
- billing goes directly to the client (no reselling);
- you can be removed cleanly at handover.

| Account | Owner | You get |
|---|---|---|
| Domain registrar | Client | (not needed: DNS moves to Cloudflare) |
| Cloudflare | Client | Member (Administrator) |
| VPS provider | Client | Project member, or SSH access only |
| MongoDB Atlas | Client (organization) | Project Owner |
| Cloudinary | Client | User (Admin) |
| Brevo / Resend | Client | Team member |
| GitHub repository | Client's organization (or yours, transferred at handover) | Maintain/Admin |
| Sentry / UptimeRobot | Client | Member |

- **Use a shared business email for sign-ups** (e.g. `tech@clientdomain.com`), not a personal one.
- **Store all passwords and keys in a password manager** you share with the client (Bitwarden or 1Password).
- **Turn on 2-factor login** on every account.

---

## 4. The whole roadmap, in order

| Phase | What | Needs money? | Done when |
|---|---|---|---|
| **A** | Create the free accounts (Atlas, Cloudinary, email, Cloudflare, GitHub) | No | You have the connection strings and keys |
| **B** | Build the API and connect website + admin ([backend.md](backend.md) Steps 3–11), all on your computer | No | Everything works locally on real data |
| **C** | Buy the VPS, secure it | **Yes** (VPS) | You can SSH in with a key; the firewall is on |
| **D** | First deployment to a **staging** address (`staging.clientdomain.com`) | No | The client can test the site at the staging address |
| **E** | Automatic deploys from GitHub | No | Pushing to `main` updates the server |
| **F** | Production services: paid Atlas with backups, email domain, monitoring | **Yes** (Atlas Flex) | Backups, alerts and email are verified |
| **G** | Launch on the real domain | No | Launch checklist ✅ |
| **H** | Handover + maintenance | — | The client has everything written down |

Phase B is the biggest piece of work. Phases C–G take about 1–2 days once B is done.

---

## Phase A — Free accounts for development

1. **Cloudflare:** add the domain (Free plan). Cloudflare shows 2 nameservers; change the nameservers at the domain registrar to those. Wait until Cloudflare says **Active** (minutes to a few hours). Don't create any website records yet.
2. **MongoDB Atlas:**
   - Create organization "Client name" → project "StarlinkBD" → **free M0 cluster**, provider AWS, region **Singapore (ap-southeast-1)**.
   - Database Access: user `starlinkbd_dev`, a strong password, role **readWrite** on the database `starlinkbd_dev`.
   - Network Access: add **your current IP**. Don't use `0.0.0.0/0`.
   - Connect → Drivers: copy the connection string into `backend/.env` as `MONGO_URI=mongodb+srv://starlinkbd_dev:<password>@<cluster>.mongodb.net/starlinkbd_dev`.
3. **Cloudinary:** create the account; note the cloud name, API key and API secret (needed in Step 6). Create the folders `starlinkbd/products` and `starlinkbd/stories`.
4. **Email:** create a Brevo or Resend account (needed in Step 5). For local testing you can use **Mailpit** instead and not send real emails.
5. **GitHub:** put the code in a **private** repository owned by the client's organization (or yours for now).

Then say **"start step 3"**.

---

## Phase B — Build and integrate the API (local)

Follow [backend.md](backend.md) Steps 3–11. Each step builds one part of the API **and** switches the matching frontend service from demo data to the real API, so the website and admin are integrated step by step:

| Step | API | Frontend switched |
|---|---|---|
| 3 | Models + seed (content, first super admin) | — |
| 4 | Public content: products, plans, stories, settings | website pages read the database |
| 5 | Admin login + email code, account | admin login |
| 6 | Admin content CRUD + image upload + activity log | admin products/plans/stories/settings |
| 7 | Customer register / verify / sign in / forgot | website sign-in |
| 8 | Orders + support form + My orders | checkout, support form, My orders |
| 9 | Admin orders, requests, customers, dashboard, admins | rest of the admin |
| 10 | Order emails | — |
| 11 | Delete the demo code, full test in English + বাংলা | — |

**Extra items to add during Phase B, needed for deployment:**
- [ ] `backend/.env`: add `HOST` (default `127.0.0.1`) and make `server.js` listen on it, so the API is never reachable from outside the server.
- [ ] `website/next.config.mjs`: `images.remotePatterns` for `res.cloudinary.com/<cloud-name>/**`, so `next/image` can show uploaded photos.
- [ ] Health checks: keep `GET /api/v1/health` (uptime monitoring uses it).

---

## Phase C — Buy and secure the server

### C1. Create the VPS
- **Image:** Ubuntu 24.04 LTS
- **Size:** 2 vCPU, 4 GB RAM, 40+ GB SSD
- **Region:** Singapore
- **SSH key:** add your **public SSH key** while creating it (create one with `ssh-keygen -t ed25519` if you don't have one)
- **Backups:** turn on the provider's backups (≈ 20% extra), so the whole server can be restored

### C2. First login and hardening
```bash
ssh root@SERVER_IP

# 1. Updates + automatic security updates
apt update && apt -y upgrade
apt -y install unattended-upgrades ufw fail2ban git curl nginx
dpkg-reconfigure -plow unattended-upgrades

# 2. A normal user for deploys (never run the apps as root)
adduser deploy
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# 3. SSH: keys only, no root login
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/; s/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

# 4. Firewall: only SSH + web (ports 3000/5000 stay closed to the internet)
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable

# 5. Swap (helps `next build` on 4 GB)
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```
**Before closing the root session,** check that `ssh deploy@SERVER_IP` works in a **new** terminal.

### C3. Node.js 24 + PM2 (as `deploy`)
```bash
ssh deploy@SERVER_IP
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt -y install nodejs
sudo npm install -g pm2
pm2 startup systemd   # run the command it prints (starts PM2 on boot)
```

### C4. Atlas: allow the server
In Atlas → Network Access, add the **VPS IP**. Create a separate production project/cluster and user later (Phase F); for staging you can use a second database `starlinkbd_staging` on the dev cluster.

---

## Phase D — First deployment

Start on **staging** (`staging.clientdomain.com`). Production is the same with other names (Phase G).

### D1. DNS (Cloudflare)
- `A` record `staging` → VPS IP, **Proxied** (orange cloud).
- SSL/TLS → mode **Full (strict)**.
- SSL/TLS → Origin Server → **Create certificate** (15 years) for `clientdomain.com, *.clientdomain.com`. Save the certificate and key on the server:
  ```bash
  sudo mkdir -p /etc/ssl/cloudflare
  sudo nano /etc/ssl/cloudflare/origin.pem      # paste the certificate
  sudo nano /etc/ssl/cloudflare/origin.key      # paste the private key
  sudo chmod 600 /etc/ssl/cloudflare/origin.key
  ```

### D2. Code and environment files
```bash
sudo mkdir -p /var/www && sudo chown deploy:deploy /var/www
cd /var/www
git clone git@github.com:CLIENT_ORG/starlinkbd.git staging   # add the server's SSH key as a read-only GitHub deploy key first
cd staging
```

`backend/.env` (staging):
```bash
NODE_ENV=production
HOST=127.0.0.1
PORT=5001
MONGO_URI=mongodb+srv://...@.../starlinkbd_staging
APP_URL=https://staging.clientdomain.com
TRUST_PROXY=loopback
ADMIN_PATH=<a NEW random value for staging>      # openssl rand -hex 16
JWT_ACCESS_SECRET=<new>  OTP_SECRET=<new>
CLOUDINARY_FOLDER=starlinkbd-staging             # production keeps the default: starlinkbd
SENTRY_DSN=<from sentry.io>                      # same project; errors are tagged staging/production by NODE_ENV
# + Cloudinary + email keys (see backend/.env.example for every key)
# The server refuses to start in production with an http APP_URL, no ADMIN_PATH, no SMTP or a *_test database.
```
`website/.env.local` (staging):
```bash
ADMIN_PATH=<same value as backend/.env>
API_ORIGIN=http://127.0.0.1:5001
ADMIN_ORIGIN=http://127.0.0.1:3003               # the admin app (production: 3002)
```
`admin/.env.local` (staging):
```bash
ADMIN_PATH=<same value as backend/.env>          # baked in at build time: rebuild the admin after changing it
API_ORIGIN=http://127.0.0.1:5001
```
- **Every environment gets its own secrets** (dev ≠ staging ≠ production), including a different `ADMIN_PATH`.
- Keep env files **only on the server**, with `chmod 600`.
- Ports — production: website **3000**, admin **3002**, API **5000**; staging: website **3001**, admin **3003**, API **5001**. All can run on the same VPS. Nginx only talks to the website (it forwards `/<ADMIN_PATH>` and `/api/v1` itself); the admin and API ports stay on 127.0.0.1.

### D3. Build and start with PM2
`ecosystem.config.cjs` (repo root):
```js
// PM2 apps. Usage: pm2 start ecosystem.config.cjs --only "staging-*"
module.exports = {
  apps: [
    { name: 'prod-api', cwd: '/var/www/production/backend', script: 'src/server.js', instances: 1, max_memory_restart: '400M' },
    { name: 'prod-web', cwd: '/var/www/production/website', script: 'node_modules/next/dist/bin/next', args: 'start -p 3000 -H 127.0.0.1', max_memory_restart: '700M' },
    { name: 'prod-admin', cwd: '/var/www/production/admin', script: 'node_modules/next/dist/bin/next', args: 'start -p 3002 -H 127.0.0.1', max_memory_restart: '500M' },
    { name: 'staging-api', cwd: '/var/www/staging/backend', script: 'src/server.js', max_memory_restart: '300M' },
    { name: 'staging-web', cwd: '/var/www/staging/website', script: 'node_modules/next/dist/bin/next', args: 'start -p 3001 -H 127.0.0.1', max_memory_restart: '500M' },
    { name: 'staging-admin', cwd: '/var/www/staging/admin', script: 'node_modules/next/dist/bin/next', args: 'start -p 3003 -H 127.0.0.1', max_memory_restart: '400M' },
  ],
};
```
```bash
cd /var/www/staging
npm ci --prefix backend --omit=dev
npm ci --prefix website && npm run build --prefix website
npm ci --prefix admin && npm run build --prefix admin
npm run seed --prefix backend         # first time only: content + first super admin
pm2 start ecosystem.config.cjs --only "staging-api,staging-web,staging-admin"
pm2 save
curl http://127.0.0.1:5001/api/v1/health
```

### D4. Nginx
`/etc/nginx/sites-available/staging.clientdomain.com`:
```nginx
# Cloudflare sends the visitor IP in CF-Connecting-IP. Trust it ONLY from Cloudflare.
# Full list: https://www.cloudflare.com/ips/ (update occasionally)
set_real_ip_from 173.245.48.0/20;   set_real_ip_from 103.21.244.0/22;
set_real_ip_from 103.22.200.0/22;   set_real_ip_from 103.31.4.0/22;
set_real_ip_from 141.101.64.0/18;   set_real_ip_from 108.162.192.0/18;
set_real_ip_from 190.93.240.0/20;   set_real_ip_from 188.114.96.0/20;
set_real_ip_from 197.234.240.0/22;  set_real_ip_from 198.41.128.0/17;
set_real_ip_from 162.158.0.0/15;    set_real_ip_from 104.16.0.0/13;
set_real_ip_from 104.24.0.0/14;     set_real_ip_from 172.64.0.0/13;
set_real_ip_from 131.0.72.0/22;
real_ip_header CF-Connecting-IP;

server {
  listen 80;
  server_name staging.clientdomain.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl;
  http2 on;
  server_name staging.clientdomain.com;

  ssl_certificate     /etc/ssl/cloudflare/origin.pem;
  ssl_certificate_key /etc/ssl/cloudflare/origin.key;

  client_max_body_size 1m;          # API bodies are small; images go straight to Cloudinary
  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;

  # Staging only: hide from Google + password-protect (sudo htpasswd -c /etc/nginx/.htpasswd client)
  add_header X-Robots-Tag "noindex, nofollow" always;
  auth_basic "Staging";
  auth_basic_user_file /etc/nginx/.htpasswd;

  # API → Express directly (Nginx sets the real visitor IP for rate limits)
  location /api/ {
    proxy_pass http://127.0.0.1:5001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # real IP (from CF-Connecting-IP above); overwrite, never append
    proxy_set_header X-Forwarded-Proto https;
    proxy_read_timeout 30s;
  }

  # Next.js static files: cache for a long time (file names change on every build)
  location /_next/static/ {
    proxy_pass http://127.0.0.1:3001;
    add_header Cache-Control "public, max-age=31536000, immutable";
  }

  # Everything else → Next.js (website + admin at the secret path)
  location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```
```bash
sudo apt -y install apache2-utils && sudo htpasswd -c /etc/nginx/.htpasswd client
sudo ln -s /etc/nginx/sites-available/staging.clientdomain.com /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

**Done when:**
- https://staging.clientdomain.com opens after the password prompt.
- `/admin` shows 404.
- `/<staging ADMIN_PATH>/login` shows the admin login.
- The emailed code arrives, and you can sign in.

Send the client the staging address and password so they can test.

---

## Phase E — Automatic deploys (GitHub Actions)

**Branch flow:** `develop` → staging, `main` → production. Open a pull request into `main` only after the client approves staging.

`scripts/deploy.sh` (repo root, runs **on the server**):
```bash
#!/usr/bin/env bash
# Usage: scripts/deploy.sh staging|production
set -euo pipefail
ENV="$1"; DIR="/var/www/$ENV"
BRANCH=$([ "$ENV" = production ] && echo main || echo develop)
PREFIX=$([ "$ENV" = production ] && echo prod || echo staging)
cd "$DIR"
git fetch --quiet origin "$BRANCH" && git reset --hard "origin/$BRANCH"
npm ci --prefix backend --omit=dev
npm ci --prefix website && npm ci --prefix admin
npm run build --prefix website && npm run build --prefix admin   # old version keeps serving during the build
pm2 reload "$PREFIX-api" "$PREFIX-web" "$PREFIX-admin" --update-env  # zero-downtime restart
sleep 3
curl -fsS "http://127.0.0.1:$([ "$ENV" = production ] && echo 5000 || echo 5001)/api/v1/health" > /dev/null && echo "✅ $ENV deployed"
```

`.github/workflows/deploy.yml`:
```yaml
name: Test and deploy
on:
  push:
    branches: [develop, main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24 }
      - run: npm ci --prefix backend && npm test --prefix backend
      - run: npm ci --prefix website && npm run lint --prefix website && npm run build --prefix website
        env: { ADMIN_PATH: ci-placeholder, API_ORIGIN: http://127.0.0.1:5000 }
      - run: npm ci --prefix admin && npm run lint --prefix admin && npm run build --prefix admin
        env: { ADMIN_PATH: ci-placeholder, API_ORIGIN: http://127.0.0.1:5000 }

  deploy:
    needs: test
    runs-on: ubuntu-latest
    environment: ${{ github.ref_name == 'main' && 'production' || 'staging' }}   # production can require approval
    steps:
      - name: Deploy over SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.SSH_HOST }}
          username: deploy
          key: ${{ secrets.SSH_KEY }}
          script: /var/www/${{ github.ref_name == 'main' && 'production' || 'staging' }}/scripts/deploy.sh ${{ github.ref_name == 'main' && 'production' || 'staging' }}
```

GitHub repo → Settings:
- **Secrets:** `SSH_HOST` (the VPS IP) and `SSH_KEY` (a private key made only for deploys; put its public key in `~deploy/.ssh/authorized_keys`).
- **Environments:** create `production` and require **your approval** before it runs.

**Done when:** pushing to `develop` updates staging, the tests run first, and a failed test stops the deploy.

---

## Phase F — Production services

- [ ] **Atlas production:**
  - a separate project **or** cluster for production, **Flex tier** (backups included), Singapore;
  - user `starlinkbd_prod` with readWrite on `starlinkbd` only;
  - Network Access: **VPS IP only**.
- [ ] **Second backup copy** (protects against account problems): a nightly `mongodump` to Backblaze B2 or Cloudflare R2, keeping 14 days.
  ```bash
  # crontab -e (as deploy) — needs mongodb-database-tools + rclone configured
  30 2 * * * mongodump --uri="$PROD_MONGO_URI" --archive --gzip | rclone rcat r2:starlinkbd-backups/db-$(date +\%F).gz && rclone delete --min-age 14d r2:starlinkbd-backups
  ```
  **Test a restore once** (into a test database) — a backup you never restored is not a backup.
- [ ] **Email domain** (Brevo/Resend → add domain): add the SPF, DKIM and DMARC records they show in Cloudflare DNS (DNS only, grey cloud). Send from `no-reply@clientdomain.com`. Send a test to Gmail and check that it doesn't land in spam.
- [ ] **Cloudinary:** production uploads stay in `starlinkbd/…` (where the live photos already are); staging uses `CLOUDINARY_FOLDER=starlinkbd-staging` and tests use `starlinkbd-test`. Each server deletes photos only inside its own folder. Limit uploads to 8 MB in Cloudinary → Settings → Upload → upload limits.
- [ ] **Monitoring:**
  - UptimeRobot checks `https://clientdomain.com/api/v1/health` and the home page every 5 min, and alerts you and the client by email;
  - Sentry (free) for errors in the API and the Next.js app;
  - `pm2 install pm2-logrotate` so log files don't fill the disk.
- [ ] **Cloudflare security:**
  - WAF → Rate limiting rule: `/api/v1/admin/auth/*` and `/api/v1/auth/*`, 20 requests a minute per IP → Block;
  - Bot Fight Mode on;
  - Always Use HTTPS on;
  - minimum TLS 1.2.

---

## Phase G — Launch checklist

**Production setup** (same as Phase D with production names):
- [ ] `/var/www/production`, `.env` files with **new** production secrets and a **new `ADMIN_PATH`**, ports 3000/5000
- [ ] Nginx site for `clientdomain.com` + `www` (redirect `www` → bare domain or the reverse), **without** basic auth or `noindex`
- [ ] Cloudflare DNS: `A @` and `A www` → VPS IP (proxied)
- [ ] `npm run seed` on the production database: content + the client's super-admin email
- [ ] `pm2 start ecosystem.config.cjs --only "prod-api,prod-web,prod-admin" && pm2 save`

**Test on the live domain (English + বাংলা, phone + desktop):**
- [ ] Register with a real email → code arrives → verify → sign in → forgot password
- [ ] Shop → cart → checkout → order appears in admin → confirm → customer sees "Confirmed" → cancel with reason → customer sees reason, stock restored
- [ ] Start → plan → checkout → order
- [ ] Support form → appears in admin Requests
- [ ] Admin: upload product photos, edit settings (both languages), invite a second admin → invite email → accept
- [ ] `/admin` → 404; the secret path works; an admin cookie doesn't work on customer pages and the reverse
- [ ] https://securityheaders.com and https://www.ssllabs.com/ssltest/ show good grades
- [ ] Lighthouse (Chrome DevTools) on the home page and shop: performance and accessibility ≥ 90 on mobile

**Content and legal:**
- [ ] Replace the demo content (prices, phone, office address, stories) with the client's real content
- [ ] Footer legal text: the client's **authorization/reseller statement** for Starlink (the trademark is SpaceX's; the client must confirm they are allowed to sell and use the name/logo)
- [ ] Privacy policy and terms pages (the site collects names, phones, addresses and ID details by phone)
- [ ] `robots.txt` + `sitemap.xml`; the admin path stays `noindex` (already set)

**Go live:** remove staging from Google if it was indexed, announce, and watch logs (`pm2 logs`) and Sentry closely for the first 48 hours.

---

## Phase H — Handover and maintenance

**Give the client (in the shared password manager plus one PDF):**
- every account, its owner, and its monthly cost (§2–3);
- the admin URL with the **secret path** and their super-admin login. Tell them never to share the URL publicly;
- how to: add products/plans/stories, edit site texts (English + বাংলা), handle orders by phone (confirm/cancel), invite staff admins;
- whom to call when the site is down; your support terms (response time, monthly fee).

**Regular maintenance (put it in the contract):**

| How often | Task |
|---|---|
| Automatic | OS security updates (unattended-upgrades), database backups, uptime alerts |
| Weekly | Check Sentry errors and the PM2 status (`pm2 status`) |
| Monthly | `npm audit` and dependency updates on `develop` → test on staging → release; check disk space; check that backups exist |
| Every 3 months | Test a database restore; rotate secrets if anyone left the team; review admin accounts (remove ex-staff) |
| Yearly | Domain renewal (turn on auto-renew); Cloudflare origin certificate (valid 15 years); Node.js LTS upgrade |

**When an admin leaves:** deactivate them in Admin → Admins. For extra safety, change `ADMIN_PATH` (env on the server + `pm2 reload`) so they no longer know the login address.

---

## Troubleshooting

| Problem | Check |
|---|---|
| 502 Bad Gateway | `pm2 status`; `pm2 logs prod-web --lines 50`; is the app on the port Nginx expects? |
| The site loads but logins fail | Cookies need HTTPS: is the Cloudflare SSL mode **Full (strict)**? Is `NODE_ENV=production`? |
| "Too many requests" for everyone | Nginx isn't passing the real IP: check `real_ip_header CF-Connecting-IP` and `X-Forwarded-For $remote_addr` |
| API says database unavailable | Atlas → Network Access: is the VPS IP allowed? Is the Atlas cluster paused (free tier pauses when unused)? |
| Emails in spam | SPF/DKIM/DMARC records verified in Brevo/Resend? Sending from your own domain? |
| Images don't show | `images.remotePatterns` in `next.config.mjs`; Cloudinary URL from the right cloud |
| `next build` killed | Out of memory: check the swap (`free -h`), or build in GitHub Actions and copy the `.next` folder |
| Admin page 404 at the secret path | `ADMIN_PATH` is the same in `website/.env.local`, `admin/.env.local` and `backend/.env`, the admin app is running (`ADMIN_ORIGIN` in `website/.env.local` points at it), and both apps were rebuilt + reloaded after changing it (the admin bakes the path in at build time) |
