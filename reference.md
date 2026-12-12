# Design Reference — StarlinkBD User Website

Source: `Starlink Bangladesh – Fast internet, anywhere in Bangladesh (1).html` (single-page concept, provided by the client).
This document describes the **concept** the user website should follow: look, sections, content and behaviour.
It is a reference only; it does not change the current code structure.

---

## 1. Overall concept

- One-page marketing site for satellite internet in Bangladesh.
- **Dark theme**, cinematic full-screen hero, then simple card-based sections.
- Calm, premium look: lots of spacing, few colors, one gold accent.
- Bilingual touch: English content with a Bangla (`বাংলাদেশ`) mark next to the logo.
- Mobile-first and fully responsive.

---

## 2. Design tokens

### Colors

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0a1019` | Page background (very dark navy) |
| `--ink` | `#eef2f8` | Main text |
| `--mute` | `#9aa8bd` | Secondary text, card descriptions, footer |
| `--card` | `#101926` | Card background |
| `--line` | `#223249` | Card borders, section dividers |
| `--acc` | `#f5b94a` | **Accent (gold)**: primary buttons, focus ring |
| `--accink` | `#1a1204` | Text on gold buttons |
| `--band` | `#0d1522` | Alternate section background (Plans) |

Hero sky colors: gradient `#6e8196 → #8aa8c6 → #a9cdf2`, night `#060912`.
`color-scheme: dark`.

### Typography

| Element | Style |
|---|---|
| Body font | **Barlow**, fallback Segoe UI, Roboto, Arial, sans-serif; line-height 1.55 |
| Bangla font | **Noto Sans Bengali** |
| Logo | 700 weight, letter-spacing `.38em`, 1.25rem, uppercase `STARLINK` |
| H1 | `clamp(2.6rem, 6vw, 4.4rem)`, 700, line-height 1.04, soft text-shadow |
| H2 | `clamp(1.8rem, 3.5vw, 2.6rem)`, line-height 1.15 |
| H3 (cards) | 1.2rem |
| Hero subtitle | 1.2rem, 90% opacity |
| Price | 1.9rem, 700 |

### Shape & spacing

- Border radius: **8px** (buttons, inputs, nav pills), **12px** (cards).
- Section padding: `84px` vertical, `clamp(18px, 8vw, 160px)` horizontal.
- Card padding: `26px`; grid gap: `20px`.
- Grid: `repeat(auto-fit, minmax(250px, 1fr))` (auto 1→2→3 columns).
- Focus: `3px solid` gold outline, `2px` offset (accessibility).
- Smooth scrolling for in-page anchor links.

---

## 3. Page sections (top → bottom)

### 3.1 Header (overlays the hero)
- Absolutely positioned over the hero, transparent, white text.
- Left: logo `STARLINK` + `বাংলাদেশ` (Bangla).
- Nav links: **Personal · Business · Learn · Support · Company · Shop**.
  - Pill style: `8px 14px` padding, hover/active = `rgba(255,255,255,.2)` background.
- Mobile (≤ 860px): nav and Bangla mark are hidden (→ we add a hamburger menu).

### 3.2 Hero (full screen)
- Height `100vh` / `100svh`, content aligned to the **bottom**.
- Background is layered:
  1. **Day** layer: blue sky gradient + an SVG illustration (hill slopes, fence posts, a satellite dish) at bottom-right.
  2. **Night** layer: photo of a dusk sky with a line of satellites, left ~72% of the screen, fades out to the right (mask). It **fades in over 2.8s** on load (“dusk” animation).
  3. Dark gradient overlay that blends into the page background at the bottom.
- Content block (max 560px):
  - **H1:** “Starlink for Bangladesh”
  - **Sub:** “Reliable high-speed internet for homes, businesses and remote sites.”
  - **Address input** (glass style: translucent white, blur, white border).
  - **“Get started”** gold full-width button.
  - Status message below.
- Behaviour: empty address → “Enter your address to check coverage.”;
  with address → “Thanks. We will check coverage for “…” and contact you.”
  (Later: save as a coverage/lead request through the API.)

### 3.3 Business / Why us — `#business`
- **H2:** “Internet that works where fiber doesn’t”
- **Lead:** “Factories, farms, resorts, ships and river-side offices: get a stable connection without waiting for cables to be laid.”
- 3 feature cards:
  | Title | Text |
  |---|---|
  | Fast setup | Plug in, point at the sky and get online. Our team can install on site. |
  | Covers remote areas | From Dhaka rooftops to the Chittagong Hill Tracts, Sundarbans and char lands. |
  | Local support | Bangla and English help by phone, WhatsApp and email. |

### 3.4 Plans — `#plans` (band background)
- **H2:** “Choose a plan”
- **Lead:** “Example plans and prices. Replace them with your real offers.”
- 3 plan cards (title, description, price, gold button):
  | Plan | Description | Price | Button |
  |---|---|---|---|
  | Home | For families and remote work. | ৳ 0,000/mo | Order |
  | Business | Priority speeds for offices and shops. | ৳ 0,000/mo | Order |
  | Fixed site | Dedicated service for factories, farms and resorts. | Contact us | Get a quote |
- Prices are placeholders → will come from the database (admin-managed).

### 3.5 Support / Contact — `#support`
- **H2:** “Talk to our team”
- **Lead:** “Tell us your location and needs. We reply within one working day.”
- 3 contact cards: **Phone / WhatsApp** (`+880 1X XX XXX XXX`), **Email** (`hello@starlinkbangladesh.com`), **Office** (`Your address, Dhaka`). All placeholders.

### 3.6 Footer — `#company`
- `© 2026 starlinkbangladesh.com`
- “Starlink is a trademark of SpaceX. Add your authorization or affiliation statement here.”
- Muted text, flex row that wraps on mobile.

---

## 4. Responsive rules

| Breakpoint | Behaviour |
|---|---|
| > 860px | Full nav visible; hero content offset to the right of center; night photo on the left 72%. |
| ≤ 860px | Nav + Bangla mark hidden (use hamburger), hero content full width, night photo on top 62% fading downward, day SVG enlarged (130vw) at 60% opacity. |
| Cards | Auto-fit grid: 1 column on phones, up to 3 on desktop. |
| Reduced motion | No fade-in animation; night image shown immediately. |

Also: respects iPhone safe areas (`env(safe-area-inset-*)`).

---

## 5. Mapping to our project

| Reference part | Where it goes in `website/src` |
|---|---|
| Colors / fonts | `app/globals.css` (Tailwind `@theme` tokens) + `next/font` (Barlow, Noto Sans Bengali) in `app/layout.js` |
| Header | `user/components/Navbar.jsx` (transparent over hero, hamburger on mobile) |
| Hero + address form | `user/components/home/Hero.jsx` (+ client component for the form) |
| Feature cards | `user/components/home/Features.jsx` |
| Plans | `user/components/home/Plans.jsx` (data from API later; admin edits plans) |
| Contact cards | `user/components/home/Contact.jsx` |
| Footer | `user/components/Footer.jsx` |
| Card / Button / Section | `shared/components/` (reusable) |
| Hero images | `public/images/` (extract the embedded night photo; turn the SVG into a component) |

### Data that the admin panel should manage later
- **Plans** (name, description, price, button type: order / quote).
- **Coverage / lead requests** from the hero address form.
- **Contact info** (phone, WhatsApp, email, office address).

---

## 6. Notes

- All prices, phone, email and address are **placeholders** in the reference.
- “Starlink” is a SpaceX trademark. The footer must contain the real authorization / reseller statement before launch.
- The reference is a single static HTML page; in our app, nav links can stay as in-page anchors (`#plans`, `#support`) on the home page or become real routes (`/plans`, `/support`) later.
