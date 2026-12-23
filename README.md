# AR Web Store

An interactive **3D & Augmented Reality** furniture webstore built with **React 18**, **Vite**, **Tailwind CSS**, **Google Model Viewer**, **Three.js / WebXR**, and **Vercel Serverless Functions**.

Customers can browse the catalog with instant thumbnails, toggle live 3D previews right inside product cards, inspect hotspots and material variants, scan dynamic QR codes to launch AR on iOS/Android, arrange multiple products together in the **3D Room & Multi-AR Studio**, manage a persistent cart and wishlist, register/sign in with JWT authentication, place orders, and view order history.

---

## Features

- **Instant Catalog Loading:** Crisp thumbnails render immediately with zero backend cold-start dependency. Toggle interactive 3D previews on demand per card.
- **Interactive 3D Viewer:** Orbit, pan, zoom, auto-rotate toggle, fullscreen mode, orbit navigation help dialog, clickable product annotations/hotspots, and automatic material variant selector.
- **Single-Product AR:** Supports **WebXR** (Android Chrome), **Scene Viewer** (Android GLB), and **Quick Look** (iOS USDZ where `.usdz` assets exist) plus dynamic origin-aware QR codes (`/?ar=true&model=<id>`).
- **3D Room & Multi-AR Studio (`/multi-ar-mobile`):**
  - Genuine **Three.js + WebXR** hit-testing, reticle placement, touch pinch-to-scale, two-finger rotation, and `< 0.5m` collision-distance warnings on supported AR devices.
  - Interactive **Three.js 3D Floor Staging Studio** fallback on desktop and non-WebXR browsers so every visitor can place, drag, rotate, scale, and test spacing on real `.glb` models.
- **Multi-AR Hub (`/multi-ar`):** Generates a live QR code pointing to your deployment URL for all saved wishlist items.
- **Cart & Wishlist Persistence:** Stored in `localStorage` so selections survive refreshes.
- **Secure Auth & Orders API:** Password hashing with `bcryptjs`, signed JWT auth (`401` on invalid/expired tokens), rate limiting, strict input validation, and **server-authoritative order pricing** computed from the shared catalog.
- **PostgreSQL Ready:** Works seamlessly with **Neon** or **Supabase** free-tier PostgreSQL via `DATABASE_URL` (auto-creates schema on first request), with a gitignored local JSON store for offline local development.
- **Modern Responsive UI:** Light & dark mode, accessible controls, toast notifications, mobile navigation, and zero fake data.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, Lucide React |
| 3D / AR | `@google/model-viewer` 4.1, `three` 0.172 (GLTFLoader, OrbitControls, ARButton WebXR), `qrcode` |
| Backend | Vercel Serverless Functions (`api/*.js`, Node.js 20+ ESM) |
| Auth | `bcryptjs`, `jsonwebtoken`, `jwt-decode` |
| Database | PostgreSQL (`pg`) — Neon / Supabase free tier (local JSON fallback in dev only) |
| Hosting | Vercel (Hobby plan compatible) |

---

## Architecture

```text
webstore/
├── api/
│   ├── _lib/
│   │   ├── auth.js         # JWT signing & verification (requires JWT_SECRET on Vercel)
│   │   ├── cors.js         # CORS & OPTIONS handling
│   │   ├── rateLimit.js    # Best-effort per-instance auth rate limiter
│   │   └── store.js        # PostgreSQL adapter (Neon/Supabase) + local dev JSON fallback
│   ├── health.js           # GET /api/health
│   ├── login.js            # POST /api/login
│   ├── orders.js           # POST /api/orders (JWT protected, server-computed totals)
│   ├── orders/
│   │   └── history.js      # GET /api/orders/history (JWT protected)
│   ├── products.js         # GET /api/products & /api/products/:id rewrite
│   └── register.js         # POST /api/register
├── public/
│   ├── images/             # 6 product thumbnail PNGs (~380 KB total)
│   ├── models/             # 6 active GLBs + 4 USDZs (~46.7 MB total, max file 12.7 MB)
│   ├── favicon.ico
│   ├── logo192.png
│   ├── logo512.png
│   ├── manifest.json
│   └── robots.txt
├── shared/
│   └── products.js         # Single source of truth for catalog & annotations
├── src/
│   ├── components/         # Header, Footer, ModelViewerCard, ProductCard, QRCodeCard, etc.
│   ├── context/            # Theme, Toast, Auth, Cart, Wishlist providers
│   ├── pages/              # Route-level code-split views
│   ├── services/api.js     # Typed API client
│   ├── utils/format.js     # Price formatting, dynamic AR URLs, 3D distance helper
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── api.test.js         # Node test runner suite for assets, catalog, auth & orders
├── .env.example
├── .gitignore
├── .vercelignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js          # Includes local /api/* middleware matching Vercel routing
```

> The original Create React App + HTTPS Express implementation (`main/`) is preserved in Git history at commit `8e21fce`.

---

## Local Development

### Prerequisites

- **Node.js 20+** and **npm**

### Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server automatically mounts all `/api/*` serverless handlers locally using `data/local-db.json` (gitignored) when `DATABASE_URL` is not set.

### Run Production Build

```bash
npm run build
npm run preview
```

### Run Automated Tests

```bash
npm test
```

---

## Environment Variables

Copy `.env.example` to `.env.local` if you want to test with PostgreSQL or custom settings locally:

| Variable | Required on Vercel | Description |
| --- | --- | --- |
| `DATABASE_URL` | For auth & orders | PostgreSQL connection string (Neon or Supabase free tier). Tables (`users`, `orders`) are auto-created on first request. |
| `DATABASE_SSL` | Optional | Defaults to `true`. Set to `false` only for non-TLS local Postgres. |
| `JWT_SECRET` | For auth & orders | Strong random secret (≥16 chars) used to sign JWTs. Generate via `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `ALLOWED_ORIGINS` | Optional | Comma-separated allowed CORS origins (defaults to same-origin). |
| `VITE_PUBLIC_SITE_URL` | Optional | Override origin for AR QR codes (defaults to `window.location.origin` automatically). |

> **Note:** Without `DATABASE_URL` and `JWT_SECRET`, the catalog, interactive 3D viewer, AR deep links, QR codes, Multi-AR / 3D Room Studio, wishlist, and cart all continue to work immediately on Vercel. Auth/order endpoints honestly return HTTP `503` until PostgreSQL and `JWT_SECRET` are configured.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in the **Vercel Dashboard**.
3. Verify the detected settings (auto-configured via `vercel.json`):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Root Directory:** `./` (project root)
4. *(Recommended for full auth & orders persistence)* Provision a free PostgreSQL database on **Neon** or **Supabase**, then add `DATABASE_URL` and `JWT_SECRET` under **Settings → Environment Variables**.
5. Click **Deploy**.

### Database Setup (Neon or Supabase Free Tier)

1. Create a free project on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the PostgreSQL connection string into `DATABASE_URL` in Vercel.
3. No manual SQL migrations are needed — `api/_lib/store.js` runs `CREATE TABLE IF NOT EXISTS` idempotently on the first database query.

---

## API Reference

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Service status, active storage mode, and auth readiness |
| `GET /api/products` | Public | Returns `{ items, categories, total }` (supports `?category=`, `?search=`, `?sort=`) |
| `GET /api/products/:id` | Public | Returns a single product object (rewritten to `/api/products?id=:id`) |
| `POST /api/register` | Public | Creates a user account (`{ name, email, password }`) |
| `POST /api/login` | Public | Authenticates and returns `{ token, user }` (JWT valid for 2h) |
| `POST /api/orders` | Bearer JWT | Creates an order using server-verified catalog prices |
| `GET /api/orders/history` | Bearer JWT | Lists the authenticated user's orders newest-first |

---

## Free-Tier Compatibility & Limitations

- **Vercel Hobby Plan:** Fully compatible. All 10 active 3D model files total **46.7 MB**, with the largest file (`pot.glb`) at **12.7 MB** — well below the Hobby plan's 100 MB per-file static asset limit.
- **No hibernation / wake-up screens:** The frontend is served as static assets from Vercel's global Edge CDN and loads instantaneously after prolonged inactivity.
- **AR Device Support:** True camera-based WebXR hit-testing requires a WebXR-capable browser (e.g., Chrome on ARCore Android devices). iOS Safari opens Quick Look for the 4 products that include genuine `.usdz` assets (`Sheen Chair`, `Office Chair`, `Red Pot`, `Painting`). Desktop visitors get the full interactive 3D viewer and 3D Room Floor Studio.
- **Checkout:** Payment options are for demonstration only — no real payment processor (Stripe/Razorpay) is integrated.
- **Rate Limiting:** The built-in limiter is per warm serverless instance. For strict global rate limiting under heavy traffic, enable Vercel Firewall rules or Upstash Redis.
- **Optional External Database Sleep:** Neon free-tier databases auto-suspend after inactivity and wake transparently in ~0.5–2 seconds on the first auth/order request; the storefront itself never waits on the database.
