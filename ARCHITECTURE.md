# Frontend Architecture & Scalability Plan (Middle+)

Detailed full-stack scaling calculations and diagrams are also documented in the backend [`ARCHITECTURE.md`](../dzen_test_back/ARCHITECTURE.md).

## 1. Implemented Frontend Optimizations

- **Dynamic Server-Side Rendering (SSR) & RTK Query Cache Hydration**:
  - Core inventory routes (`/orders`, `/products`) use `export const dynamic = 'force-dynamic'` with server-side initial data loaders (`src/lib/api/server-api.ts` via `INTERNAL_API_URL` and `httpOnly` `access_token` cookie issued by the backend).
  - Client pages hydrate the RTK Query cache directly via `upsertQueryData` before enabling subscriptions, eliminating duplicate first-render HTTP requests while preserving full tag invalidation on mutations and WebSocket events.
  - Server Components intentionally **do not** invoke `/api/auth/refresh` because refresh tokens rotate on every use and RSC cannot forward `Set-Cookie` headers back to the browser; unauthenticated SSR requests degrade gracefully to client-side auth bootstrap.
- **Cross-Tab JWT Refresh Coordination (`Web Locks API` + `BroadcastChannel`)**:
  - `refreshSessionSingleFlight` acquires a browser-wide `navigator.locks` mutex (`dzen_auth_refresh`) and checks whether another tab already broadcast rotated credentials while waiting, preventing false RFC 9700 refresh-token reuse revocation across concurrent tabs.
- **Route & Modal Code Splitting (`next/dynamic`)**: Heavy modal forms (`react-hook-form` + `zod`) and `OrderDetailsPanel` are lazily loaded on demand rather than bundled into the initial `/orders` or `/products` payload.
- **Scoped Styles**: Colocated `*.module.scss` files with BEM naming prevent CSS bloat and cross-component regressions, while Bootstrap provides standard grid/form primitives.
- **Real-Time Presence & EDA Cache Sync (`SocketProvider`)**:
  - A single persistent Socket.IO connection connects immediately on mount — including on `/login` — so the active-tabs counter (`activeSessions`) accurately reflects all open application tabs regardless of authentication state.
  - When the JWT access token rotates (every 15 minutes), `SocketProvider` updates `socket.auth` and emits `auth:refresh` over the **existing** connection instead of disconnecting/reconnecting, preventing `activeSessions` counter flicker. On logout, it emits `auth:logout` to leave private inventory rooms while keeping presence active.
  - `inventoryChanged` events use selective entity-aware tag invalidation, a `250ms` client batching window, local mutation echo suppression, and automatic list resync after reconnects.
- **Offline-Capable Shell (`PWA`)**: `src/app/manifest.ts` + `public/sw.js` precache `/offline.html` and immutable static assets (`/_next/static/`, icons, WASM binary), cache successful HTML navigations (`Network-First` in `PAGES_CACHE`), fall back to cached pages or `/offline.html` when offline, and automatically purge `PAGES_CACHE` on user logout (`CLEAR_USER_CACHE`) to prevent cross-user HTML leakage on shared browsers.
- **Client Persistence (`Web Storage`)**: `localStorage` persists locale (`ru`/`en`) and `productTypeFilter`; `sessionStorage` isolates `selectedOrderId` and `searchQuery` per tab.

---

## 2. Micro Frontend Architecture (Next.js Multi-Zones)

The codebase enforces decoupled feature boundaries (`src/types/common.types.ts` + ESLint `no-restricted-imports` rules) and implements a **Next.js Multi-Zones** deployment:

- **Host Shell (`dzen_test_front`, port `3000`)**: serves `/orders`, `/products`, `/map`, `/settings`, and `/login`. When `ANALYTICS_ZONE_URL` is configured (enabled in `docker-compose.yml`), `next.config.ts` proxies `/analytics`, `/analytics/:path*`, and `/analytics-static/:path*` to the independent Analytics Zone.
- **Independent Analytics Zone (`zones/analytics-zone`, port `3001`)**: standalone Next.js application with its own `package.json`, `next.config.ts` (`basePath: '/analytics'`, `assetPrefix: '/analytics-static'`), and `Dockerfile`, independently buildable and deployable.

```mermaid
flowchart TD
  Shell["Host Shell (TopMenu, NavigationMenu, SocketProvider, I18nProvider)"]
  Shell --> OrdersZone["Orders Micro Frontend (/orders)"]
  Shell --> ProductsZone["Products Micro Frontend (/products)"]
  Shell --> AnalyticsZone["Analytics & Map Zone (/analytics, /map)"]
  OrdersZone --> SharedLib["Shared Packages (@inventory/ui, @inventory/helpers)"]
  ProductsZone --> SharedLib
  AnalyticsZone --> SharedLib
```

- **Migration Strategy**: Adopt **Next.js Multi-Zones** (separate deployments per domain route with independent CI/CD) or **Webpack/Turbopack Module Federation** if independent teams need runtime composition on the same route.

---

## 3. WebAssembly (WASM) Batch Financial Engine — Scope & Trade-offs

- **Engineering Trade-off (Why WASM is NOT needed for small CRUD)**:
  - For standard paginated CRUD views (10–100 rows), plain JavaScript/TypeScript aggregation takes `< 0.1ms` — introducing WASM purely for small tables would be over-engineering (consistent with the backend architecture assessment).
  - WASM becomes valuable when the client performs CPU-bound batch operations (e.g., validating and summing 50,000–100,000+ imported CSV/XLSX rows or running exact integer-cent financial rollups without blocking 60fps UI rendering).
- **Implemented AssemblyScript → WASM + Web Worker Module**:
  - Source: `wasm/inventory-calc.ts`, compiled via `npm run build:wasm` (`asc --optimize --runtime stub --noAssert`) into `public/wasm/inventory-calc.wasm` (precached by `public/sw.js`).
  - Zero-copy linear memory bridge (`src/lib/wasm/inventory-wasm.ts`): writes `USD`/`UAH` prices into `Float64Array` views and condition flags into a `Uint8Array` view inside `WebAssembly.Memory` (dynamically growing pages via `memory.grow()` for 100,000+ item batches) and computes totals in exact 64-bit integer cents (`i64` / `bigint`) without IEEE-754 floating-point drift.
  - Executed off the main thread inside a dedicated **Web Worker** (`src/workers/inventory.worker.ts`) with a `5,000ms` per-request timeout + automatic worker termination and `BigInt` TypeScript fallback (`src/lib/workers/inventory-worker-client.ts`).
- **Measured JS (`Number` & `BigInt`) vs WASM Benchmark (`npm run benchmark:wasm`, avg over 10 runs)**:

| Items | JS `Number` (ms) | JS `BigInt` (ms) | WASM Compute (ms) | WASM Marshal (ms) | WASM Total (ms) | vs `BigInt` |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0.009 | 0.057 | 0.002 | 0.007 | 0.009 | 6.41x |
| 10,000 | 0.200 | 1.024 | 0.123 | 0.350 | 0.473 | 2.17x |
| 50,000 | 0.564 | 3.436 | 0.405 | 0.308 | 0.713 | 4.82x |
| 100,000 | 0.687 | 6.344 | 0.802 | 0.760 | 1.561 | 4.06x |

> Note: V8 JIT `number` arithmetic is comparable for simple sums within 53-bit integer limits, whereas WASM `i64` avoids 64-bit `BigInt` heap allocation overhead (~4x faster end-to-end) and runs off the main thread in a Web Worker.

---

## 4. Microservices Coordination

Under `1,000,000 messages / 24h` and `100,000 users / 24h`, the frontend connects via:
- **REST & GraphQL API** (`NEXT_PUBLIC_API_URL` / `INTERNAL_API_URL`) -> load-balanced `Inventory API` pods (with DB pagination `?page=&limit=`).
- **WebSocket** (`NEXT_PUBLIC_WS_URL`) -> `Realtime / Presence` gateway backed by `@socket.io/redis-adapter` and coalesced broadcasts (`150ms` window).
