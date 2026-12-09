# Orders & Products — Next.js Frontend

SPA/SSR application built with **Next.js App Router**, **React**, **TypeScript (strict mode)**, **Redux Toolkit + RTK Query**, **Bootstrap + BEM SCSS**, **React Hook Form + Zod**, and **Socket.IO Client**.

## Architecture

- `src/app/` — App Router layout, `Providers`, and routes (`/orders`, `/products`, `/` redirect).
- `src/components/layout/` — `TopMenu` (search, real-time clock, Socket.IO active-tabs counter) and `NavigationMenu` (App Router links, active state, mobile drawer).
- `src/components/providers/` — `SocketProvider` managing a single shared Socket.IO connection across the app.
- `src/components/ui/` — Reusable `ConfirmDeleteModal`, `Loader`, `ErrorState`, `EmptyState`, `PageTransition`, and SVG icons.
- `src/features/orders/` — `OrdersPageClient`, `OrderRow`, `OrderDetailsPanel`, `CreateOrderModal`, `CreateProductModal`, RTK Query `ordersApi`, and TypeScript DTOs.
- `src/features/products/` — `ProductsPageClient`, `ProductRow`, RTK Query `productsApi`, and TypeScript DTOs.
- `src/store/` — Redux store factory (`makeStore`), `baseApi`, `uiSlice` (`selectedOrderId`, `productTypeFilter`, `searchQuery`), and typed hooks.
- `src/lib/` — Pure date formatting (`date-format.ts`), currency formatting (`currency-format.ts`), and singleton Socket.IO client (`socket.ts`).
- `src/styles/` — Bootstrap CSS + BEM SCSS (`globals.scss`) with `prefers-reduced-motion` support.

## Date & Currency Formatting Policy

- **Order & product timestamps**: Parsed from UTC ISO-8601 strings and formatted deterministically via `ru-RU` helpers (`MM / DD` and `DD / Ммм / YYYY`; warranty dates in `DD / MM / YYYY` and `DD Ммм YYYY`).
- **TopMenu real-time clock**: Uses `Intl.DateTimeFormat('ru-RU', ...)` in the user's local browser timezone, updating every second with `clearInterval` cleanup on unmount.
- **Currencies**: Displays persisted `USD` and `UAH` values directly without hardcoded exchange-rate conversion.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

## Local Development

Ensure the NestJS backend (`../dzen_test_back`) is running on port `4000`, then run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Scripts & Quality Gates

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run check
npm start
```

## Architecture & Scalability (Middle+)

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for details on lazy loading, EDA real-time cache sync, PWA caching, **Micro Frontend Architecture**, and **WebAssembly** evaluation.

## Docker Build

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 --build-arg NEXT_PUBLIC_WS_URL=http://localhost:4000 -t dzen-front .
docker run -p 3000:3000 dzen-front
```
