# Orders & Products — Next.js Frontend

Full-featured inventory management web application built with **Next.js 16 (App Router + SSR)**, **React 19**, **TypeScript (strict mode)**, **Redux Toolkit + RTK Query**, **Bootstrap 5 + BEM SCSS Modules**, **React Hook Form + Zod**, **Socket.IO Client**, **Recharts**, **Leaflet**, **Web Worker + AssemblyScript WASM**, **PWA**, and **Playwright E2E**.

## Demo Credentials & Links

> **Demo account** (seeded in backend `prisma/seed.ts`):
> - **Email:** `demo@inventory.local`
> - **Password:** `Demo1234!`
>
> You can also register a new account on `/login`.

- **Live Deployment:** https://dzen-test-front.vercel.app
- **Video Walkthrough:** https://youtu.be/bfP2kWWTJr8
- **Database Schema (MySQL Workbench):** located in the backend repository at [`database/schema.sql`](../dzen_test_back/database/schema.sql) (all 6 tables synchronized with Prisma; open in MySQL Workbench via *File → Import → Reverse Engineer MySQL Create Script*).

## Routes & Features

- `/login` — Sign in & registration with JWT access token (in memory) + `httpOnly` refresh cookie rotation, single-flight refresh, and cross-tab auth sync via `BroadcastChannel`.
- `/orders` — **Dynamic SSR** orders list with creation/deletion (confirmation modal), product creation with **client-side WebP/JPEG compression → Cloudinary photo upload**, product counts, dual date formats, `USD` & `UAH` totals, search, pagination, and closable `OrderDetailsPanel`.
- `/products` — **Dynamic SSR** products list with uploaded photo thumbnails (with SVG fallback), type & specification filters, search, pagination, associated order navigation, and off-thread **Web Worker + WASM** inventory summary.
- `/analytics` — KPI cards and interactive **Recharts** visualizations powered by GraphQL.
- `/map` — Interactive **Leaflet** warehouse map with order/product statistics powered by GraphQL.
- `/settings` — Profile management, password change, and session logout.
- **TopMenu** — Real-time clock (`Intl.DateTimeFormat`), search input, `ru`/`en` i18n switcher, and real-time **Socket.IO active-tabs counter** (works even before login on `/login`, syncs immediately via `sessions:sync`, and stays connected without flicker across 15-minute JWT refreshes via `auth:refresh`).

## Architecture

- `src/app/` — App Router layout, `Providers`, dynamic SSR pages (`/orders`, `/products`), and routes (`/login`, `/analytics`, `/map`, `/settings`, `/` redirect).
- `src/components/layout/` — `AppShell`, `TopMenu`, and `NavigationMenu` (App Router links, active route indicator, mobile drawer).
- `src/components/providers/` — `AuthProvider`, `SocketProvider` (single persistent Socket.IO connection), `StorageSyncProvider`, and `PwaProvider`.
- `src/components/ui/` — Reusable `ConfirmDeleteModal`, `Modal`, `Select`, `Pagination`, `Loader`, `ErrorState`, `EmptyState`, `PageTransition`, and SVG icons.
- `src/features/` — Domain modules: `auth`, `orders`, `products`, `analytics`, `warehouses`.
- `src/store/` — Redux store factory (`makeStore`), `baseApi` (REST + GraphQL + single-flight re-auth), `authSlice`, `uiSlice`, and typed hooks.
- `src/lib/` — SSR helpers (`server-api.ts`), client image compression (`image-compress.ts`), date/currency formatters, `graphql.ts`, singleton `socket.ts`, `i18n/`, `wasm/`, and `workers/`.
- `e2e/` — Functional UI end-to-end tests with **Playwright**.

## Date & Currency Formatting Policy

- **Order & product timestamps**: Parsed from UTC ISO-8601 strings and formatted deterministically via `ru-RU` / `en-US` helpers (`MM / DD` and `DD / Ммм / YYYY`; warranty dates in `DD / MM / YYYY` and `DD Ммм YYYY`).
- **TopMenu real-time clock**: Uses `Intl.DateTimeFormat` in the user's local browser timezone, updating every second with `clearInterval` cleanup on unmount.
- **Currencies**: Displays persisted `USD` and `UAH` values directly without hardcoded exchange-rate conversion.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
INTERNAL_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

## Local Development

Ensure the NestJS backend (`../dzen_test_back`) is running on port `4000` (with seed data applied), then run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and sign in with `demo@inventory.local` / `Demo1234!`.

## Full-Stack Docker Compose

To run **MySQL + Redis + NestJS Backend + Next.js Frontend** together (expects backend repository at `../dzen_test_back`):

```bash
docker compose up --build
```

Then seed the demo account once (not run automatically in production container startup):

```bash
docker compose exec backend node dist-seed/seed.js
```

Or build only the frontend image:

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 --build-arg NEXT_PUBLIC_WS_URL=http://localhost:4000 -t dzen-front .
docker run -p 3000:3000 -e INTERNAL_API_URL=http://host.docker.internal:4000 dzen-front
```

## Scripts & Quality Gates

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint
npm test               # Vitest unit & component tests
npm run test:e2e       # Playwright functional UI E2E tests
npm run build:wasm     # Recompile AssemblyScript WASM module
npm run build          # Production Next.js build
npm run check          # typecheck + lint + test + build
npm start              # Start production server
```

> First-time Playwright setup: `npx playwright install chromium`

## Architecture & Scalability (Middle+)

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for details on dynamic SSR, Socket.IO presence & token refresh lifecycle, EDA cache sync, PWA caching, **Micro Frontend Architecture**, and **WebAssembly** trade-offs.
