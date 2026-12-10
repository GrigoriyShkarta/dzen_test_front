# Frontend Architecture & Scalability Plan (Middle+)

Detailed full-stack scaling calculations and diagrams are also documented in the backend [`ARCHITECTURE.md`](../dzen_test_back/ARCHITECTURE.md).

## 1. Implemented Frontend Optimizations

- **Dynamic Server-Side Rendering (SSR) & Narrow Client Boundaries**:
  - Core inventory routes (`/orders`, `/products`) use `export const dynamic = 'force-dynamic'` with server-side initial data loaders (`src/lib/server-api.ts` via `INTERNAL_API_URL` and `cookies()`).
  - Server Components intentionally **do not** invoke `/api/auth/refresh` because refresh tokens rotate on every use and RSC cannot forward `Set-Cookie` headers back to the browser; unauthenticated SSR requests degrade gracefully to client-side auth bootstrap.
  - `"use client"` is scoped to interactive islands, keeping static shell markup outside client bundles.
- **Route & Modal Code Splitting (`next/dynamic`)**: Heavy modal forms (`react-hook-form` + `zod`) and `OrderDetailsPanel` are lazily loaded on demand rather than bundled into the initial `/orders` or `/products` payload.
- **Scoped Styles**: Colocated `*.module.scss` files with BEM naming prevent CSS bloat and cross-component regressions, while Bootstrap provides standard grid/form primitives.
- **Real-Time Presence & EDA Cache Sync (`SocketProvider`)**:
  - A single persistent Socket.IO connection connects immediately on mount — including on `/login` — so the active-tabs counter (`activeSessions`) accurately reflects all open application tabs regardless of authentication state.
  - When the JWT access token rotates (every 15 minutes), `SocketProvider` updates `socket.auth` and emits `auth:refresh` over the **existing** connection instead of disconnecting/reconnecting, preventing `activeSessions` counter flicker. On logout, it emits `auth:logout` to leave private inventory rooms while keeping presence active.
  - `inventoryChanged` events invalidate only affected RTK Query tags (`Orders`, `Order`, `Products`, `ProductTypes`, `Analytics`, `Warehouses`).
- **Offline-Capable Shell (`PWA`)**: `src/app/manifest.ts` + `public/sw.js` cache immutable static assets (`/_next/static/`, icons, WASM binary) while bypassing `/api/` and `/socket.io/`.
- **Client Persistence (`Web Storage`)**: `localStorage` persists locale (`ru`/`en`) and `productTypeFilter`; `sessionStorage` isolates `selectedOrderId` and `searchQuery` per tab.

---

## 2. Micro Frontend Architecture Path

The codebase is organized by isolated feature boundaries (`src/features/orders`, `src/features/products`, `src/features/analytics`, `src/features/warehouses`) and shared UI primitives (`src/components/ui`) so splitting into Micro Frontends requires minimal refactoring:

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
  - Executed off the main thread inside a dedicated **Web Worker** (`src/workers/inventory.worker.ts`) with an identical `BigInt` TypeScript fallback for SSR/non-WASM environments, integrated into `/products` via `useInventorySummary`.

---

## 4. Microservices Coordination

Under `1,000,000 messages / 24h` and `100,000 users / 24h`, the frontend connects via:
- **REST & GraphQL API** (`NEXT_PUBLIC_API_URL` / `INTERNAL_API_URL`) -> load-balanced `Inventory API` pods (with DB pagination `?page=&limit=`).
- **WebSocket** (`NEXT_PUBLIC_WS_URL`) -> `Realtime / Presence` gateway backed by `@socket.io/redis-adapter` and coalesced broadcasts (`150ms` window).
