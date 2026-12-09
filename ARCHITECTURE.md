# Frontend Architecture & Scalability Plan (Middle+)

Detailed full-stack scaling calculations and diagrams are also documented in the backend [`ARCHITECTURE.md`](../dzen_test_back/ARCHITECTURE.md).

## 1. Implemented Frontend Optimizations

- **Server-First Rendering & Narrow Client Boundaries**: Next.js App Router pages and `AppShell` keep static structure outside client bundles; `"use client"` is scoped to interactive islands.
- **Route & Modal Code Splitting (`next/dynamic`)**: Heavy modal forms (`react-hook-form` + `zod`) and `OrderDetailsPanel` are lazily loaded on demand rather than bundled into the initial `/orders` or `/products` payload.
- **Scoped Styles**: Colocated `*.module.scss` files with BEM naming prevent CSS bloat and cross-component regressions, while Bootstrap provides standard grid/form primitives.
- **Real-Time EDA Cache Sync (`SocketProvider`)**: A single shared Socket.IO connection listens for `inventoryChanged` events and invalidates only affected RTK Query tags (`Orders`, `Order`, `Products`, `ProductTypes`).
- **Offline-Capable Shell (`PWA`)**: `src/app/manifest.ts` + `public/sw.js` cache immutable static assets (`/_next/static/`, icons) while bypassing `/api/` and `/socket.io/`.
- **Client Persistence (`Web Storage`)**: `localStorage` persists locale (`ru`/`en`) and `productTypeFilter`; `sessionStorage` isolates `selectedOrderId` and `searchQuery` per tab.

---

## 2. Micro Frontend Architecture Path

The codebase is organized by isolated feature boundaries (`src/features/orders`, `src/features/products`) and shared UI primitives (`src/components/ui`) so splitting into Micro Frontends requires minimal refactoring:

```mermaid
flowchart TD
  Shell["Host Shell (TopMenu, NavigationMenu, SocketProvider, I18nProvider)"]
  Shell --> OrdersZone["Orders Micro Frontend (/orders)"]
  Shell --> ProductsZone["Products Micro Frontend (/products)"]
  OrdersZone --> SharedLib["Shared Packages (@inventory/ui, @inventory/helpers)"]
  ProductsZone --> SharedLib
```

- **Migration Strategy**: Adopt **Next.js Multi-Zones** (separate deployments per domain route with independent CI/CD) or **Webpack/Turbopack Module Federation** if independent teams need runtime composition on the same route.

---

## 3. WebAssembly (WASM) Batch Financial Engine

- **Implemented AssemblyScript → WASM Module**:
  - Source: `wasm/inventory-calc.ts`, compiled via `npm run build:wasm` (`asc --optimize --runtime stub --noAssert`) into `public/wasm/inventory-calc.wasm` (precached by the PWA service worker `public/sw.js`).
  - Zero-copy linear memory bridge (`src/lib/wasm/inventory-wasm.ts`): writes `USD`/`UAH` prices into `Float64Array` views and condition flags into a `Uint8Array` view directly inside `WebAssembly.Memory` (dynamically growing pages via `memory.grow()` for 100,000+ item batches) and computes totals in exact 64-bit integer cents (`i64` / `bigint`) without IEEE-754 floating-point drift.
  - Loaded lazily via `WebAssembly.instantiateStreaming` with an identical `BigInt` TypeScript fallback for SSR and non-WASM environments, and integrated into `/products` via `useInventorySummary`.
- **Scaling to Heavy Imports**: For client-side parsing/validation of 50,000–100,000+ CSV/XLSX rows, invoke `aggregateInventoryWithWasm` inside a **Web Worker** so the main UI thread stays locked at 60fps.

---

## 4. Microservices Coordination

Under `1,000,000 messages / 24h` and `100,000 users / 24h`, the frontend connects via:
- **REST API** (`NEXT_PUBLIC_API_URL`) -> load-balanced `Inventory API` pods (with optional `?page=&limit=` DB pagination).
- **WebSocket** (`NEXT_PUBLIC_WS_URL`) -> `Realtime / Presence` gateway backed by Redis Adapter and coalesced broadcasts (`150ms` window).
