# Project Research Summary

**Project:** FlashShell — Dark Kitchen Multi-Actor Frontend
**Domain:** Multi-actor real-time web application (Consumer ordering, Kitchen KDS, Delivery tracking, Admin operations)
**Researched:** 2026-03-15
**Confidence:** HIGH (stack, features, architecture) / HIGH on critical pitfalls

## Executive Summary

FlashShell is a four-actor dark kitchen management platform built on Next.js 16 (App Router) with a pre-existing Elysia backend in a separate repository. Each actor — Consumer, Kitchen KDS, Delivery, Admin — has distinct UX requirements: the Consumer panel is SEO-critical and public-facing, the Kitchen KDS is real-time and high-density, the Delivery panel is GPS-dependent and mobile-first, and the Admin panel is data-dense with financial dashboards. The standard industry approach segments these actors via Next.js Route Groups, giving each a fully isolated layout tree, provider scope, and navigation shell while sharing a single Eden Treaty API client singleton and the same Bun-powered runtime.

The recommended approach centers on end-to-end type safety via Eden Treaty (no `fetch` wrappers, no OpenAPI codegen), React Query for client-side async state, Zustand with per-actor factory stores for ephemeral client state, and a clear Server/Client Component boundary strategy. WebSocket connections — required by KDS, Consumer order tracking, and Admin alerts — must connect directly to the Elysia backend; they cannot be proxied through Next.js on Vercel. Real-time is the core product differentiator, but it is also the highest implementation risk surface.

The most critical risks are: (1) Eden Treaty type inference silently collapsing to `any` when the backend `App` type is imported across package boundaries, (2) WebSocket connections leaking due to missing `useEffect` cleanup, (3) the `"use client"` boundary being placed too high in the tree destroying SEO for the Consumer menu, and (4) relying solely on `proxy.ts` middleware for authentication (CVE-2025-29927 pattern). All four risks must be addressed in Phase 1 before feature code is written.

## Key Findings

### Recommended Stack

The project baseline (Next.js 16.1.6, React 19.2.3, TypeScript 5, Tailwind 4, Bun) is locked and cannot change. The additions required are: Eden Treaty for type-safe API calls, Zustand 5 for client state, TanStack Query 5 for async state, TanStack Table 8 for Admin inventory, Recharts 3.8 for Admin charts, React Leaflet 5 for the Delivery map, and `jose` for JWT decode in `proxy.ts`. Shadcn/UI must be installed via `shadcn@canary` — the stable CLI does not support Tailwind 4's CSS-first config.

**Core technologies:**
- `@elysiajs/eden` (Treaty 2): End-to-end type-safe API client — compile-time contract safety against the Elysia backend, including typed WebSocket `.subscribe()`
- `elysia` (dev dep, same version as backend): Required by TypeScript to infer the `App` type; version mismatch causes silent `any` fallback
- `zustand@^5`: Client-side global state (cart, session, WS registry) — use `createStore` factory pattern per Route Group, never a module-level singleton
- `@tanstack/react-query@^5`: Wraps Eden Treaty calls with caching, loading states, background refetching in Client Components
- `shadcn@canary` (CLI): Component library for Tailwind 4 + React 19; components are copied into repo, not imported as a package
- `react-leaflet@^5`: Only map library with explicit React 19 peer dep; requires `{ ssr: false }` dynamic import
- `recharts@^3.8`: React 19 compatible; use via Shadcn `<ChartContainer>` for CSS variable theming
- `jose@^5`: Edge-compatible JWT decode for `proxy.ts` role routing; `jsonwebtoken` is Node-only and cannot run in proxy
- `@tanstack/react-table@^8`: Admin inventory table; must be in a Client Component (`useReactTable` is a hook)

**Critical version requirements:**
- `elysia` dev dep must exactly match the backend version or Eden types collapse to `any`
- `react-leaflet@^5` is mandatory — v4 has React 19 type errors
- `shadcn@canary` not `shadcn@latest` (pre-mid-2025 stable does not know Tailwind 4)
- Next.js must remain `>= 15.2.3` to avoid CVE-2025-29927 middleware bypass

### Expected Features

Research identifies a clear three-tier priority structure across all four actors.

**Must have (table stakes — v1 launch):**
- Auth + JWT role-based routing via `proxy.ts` — foundation for all panels
- Consumer: Menu browsing (Server Component, SEO), persistent cart (Zustand + localStorage), order placement + confirmation, real-time order status via WebSocket
- Kitchen KDS: Incoming order stream (WebSocket), order state transitions, elapsed-time color coding, audible new-order alert, dark mode high-density layout
- Delivery: Assigned orders list, delivery status updates, GPS location transmission (10s interval), navigation deep-link to maps app
- Admin: Orders overview, revenue chart (Recharts), inventory table with low-stock alerts (TanStack Table), menu item availability toggle

**Should have (competitive — v1.x after core validation):**
- Consumer: Live delivery map (Leaflet, depends on GPS transmission being reliable), order history + one-tap reorder
- KDS: Station-based routing (requires backend tagging), "bump to done" interaction
- Admin: Average order prep time analytics, food cost percentage tracking
- Delivery: Proof of delivery photo upload

**Defer (v2+):**
- Consumer: Dietary filter/search, order issue reporting
- Admin: Inventory restock suggestions (needs usage history), order source attribution charts
- Delivery: Earnings summary (needs backend financial model)
- All of: social ratings, loyalty points, native push notifications, AI recommendations, POS terminal, multi-location management

**Key dependency chain:** Auth must exist before any panel. Consumer order placement must exist before KDS, Delivery, and Admin have data. KDS "ready" state must exist before Delivery pickup confirmation. GPS transmission must work before Consumer live map.

### Architecture Approach

The architecture follows four Route Groups (`(consumer)`, `(kitchen)`, `(delivery)`, `(admin)`) each with an isolated layout tree, `<Providers>` component, and Zustand store scope. A single Eden Treaty `api` singleton in `src/lib/api.ts` is shared across Server Components (direct `await` calls) and Client Components (inside hooks/handlers). WebSocket connections are managed by per-actor custom hooks (`use-kitchen-ws.ts`, `use-order-ws.ts`, etc.) that own the full connection lifecycle. Auth routing lives in `proxy.ts` (Next.js 16 replacement for `middleware.ts`) using `jose` to decode JWT role claims.

**Major components:**
1. `proxy.ts` — JWT decode, role claim extraction, redirect to correct Route Group; UX routing only (not security boundary)
2. `src/lib/api.ts` — Eden Treaty singleton; called server-side in RSC bodies and client-side in hooks/handlers
3. Route Group layouts (`app/(consumer|kitchen|delivery|admin)/layout.tsx`) — isolated provider trees, per-actor Zustand store instantiation
4. Per-actor WebSocket hooks (`src/hooks/use-*-ws.ts`) — connection lifecycle, typed event dispatch to Zustand store
5. Consumer page (`app/(consumer)/page.tsx`) — Server Component, SEO-critical, direct Eden Treaty call in async body
6. Kitchen KDS (`app/(kitchen)/page.tsx`) — fully Client Component, WebSocket-driven, dark mode
7. Delivery map (`app/(delivery)/map/page.tsx`) — Client Component, dynamic import React Leaflet with `{ ssr: false }`
8. Admin dashboard (`app/(admin)/page.tsx`) — Client Component, Recharts + TanStack Table, WebSocket for critical alerts

**Build order implied by architecture:** Foundation scaffolding → Auth → Consumer panel → Kitchen KDS → Delivery → Admin. Each step depends on the prior one having data to display.

### Critical Pitfalls

1. **Eden Treaty types collapse to `any` across package boundaries** — Export only `type App = typeof app` from the backend (not the runtime instance); pin identical Elysia versions in both repos; validate immediately with a smoke test (accessing a non-existent field must cause a TypeScript compile error).

2. **WebSocket connections leak without `useEffect` cleanup** — Every `ws.subscribe()` call must have a corresponding `ws.close()` in the cleanup return. React 18/19 StrictMode runs effects twice in development — if two WS connections appear in DevTools, cleanup is broken. Establish the hook pattern in Phase 1 scaffolding.

3. **`"use client"` placed too high destroys RSC benefits** — Apply the leaf rule: push `"use client"` to the smallest interactive component. The Consumer menu page must be a Server Component; only `<AddToCartButton>` is a Client Component. Verify with `next build` bundle analysis before shipping.

4. **WebSockets misconfigured for Vercel deployment** — Vercel Serverless cannot hold persistent WS connections. Browser WebSocket connections must point directly to the Elysia backend URL (`NEXT_PUBLIC_WS_URL`), never through a Next.js API route. Set environment variables from day one; validate on the first Vercel preview deployment.

5. **Middleware-only auth is bypassed by CVE-2025-29927** — `proxy.ts` is UX routing only. Server Components fetching sensitive data must independently pass the JWT to the Elysia backend. The backend must enforce role-based access on every endpoint. Keep Next.js `>= 15.2.3`.

6. **Zustand `persist` causes hydration mismatch** — Use `skipHydration` option and call `rehydrate()` inside `useEffect`. Never read persisted store state in Server Components. Cart count must initialize to `0` on both server and client, updating from store only after mount.

7. **Shadcn/UI canary CLI required — stable CLI breaks on Tailwind 4** — Always use `shadcn@canary init`. Verify `globals.css` uses `@import "tw-animate-css"` (not `tailwindcss-animate`). Validate by rendering a `<Button>`, `<Dialog>`, and `<Sheet>` in the browser immediately after init.

## Implications for Roadmap

Based on the combined dependency graph from FEATURES.md, build order from ARCHITECTURE.md, and phase-to-pitfall mapping from PITFALLS.md, the following phase structure is recommended:

### Phase 1: Foundation and Infrastructure

**Rationale:** Every actor panel depends on these pieces. Building feature code before this foundation is correct will require costly rewrites. This phase has the highest density of pitfalls that, once established correctly, prevent failures in all subsequent phases.

**Delivers:** Working project skeleton that validates the full stack integration — auth routing, Eden Treaty type inference confirmed, WebSocket pattern established, Shadcn/UI rendering correctly on Tailwind 4.

**Addresses (from FEATURES.md):** Auth + JWT role routing (P1 dependency for all actors)

**Avoids (from PITFALLS.md):**
- Eden Treaty type inference loss (verify with smoke test before any feature code)
- WebSocket URL misconfiguration for Vercel (set `NEXT_PUBLIC_WS_URL` and validate on preview deploy)
- Shadcn/UI + Tailwind 4 installation failure (canary CLI, test components in browser)
- JWT middleware-only auth vulnerability (document two-layer pattern from day one)
- `"use client"` over-use (establish documented pattern with example before any panel is built)

**Key deliverables:** `proxy.ts` role redirect, `src/lib/api.ts` Eden Treaty singleton, per-actor Route Group scaffolding, Zustand store factory pattern, `<Providers>` template, WebSocket hook template, environment variable configuration, Eden Treaty type smoke test.

### Phase 2: Consumer Panel (Core Order Flow)

**Rationale:** The Consumer panel is both the highest-value actor (SEO, public-facing, drives all downstream data) and the most architecturally complex (mixes Server Components for the menu with Client Components for cart and WebSocket order tracking). Establishing correct RSC/CC boundaries here sets the pattern for all other panels.

**Delivers:** Full consumer order loop — browsing, cart, checkout, real-time order status tracking via WebSocket.

**Addresses (from FEATURES.md):** Menu browsing (Server Component), persistent cart (Zustand + localStorage), order placement, order confirmation, real-time order status (WebSocket).

**Uses (from STACK.md):** Eden Treaty (RSC direct call for menu), Zustand cart store, TanStack Query (order history), Eden Treaty WebSocket `.subscribe()` (order tracking).

**Implements (from ARCHITECTURE.md):** Consumer Route Group layout + Providers, RSC menu data flow, Client Component cart + checkout, `useOrderWs` hook.

**Avoids (from PITFALLS.md):**
- Zustand `persist` hydration mismatch (implement `skipHydration` pattern in cart store from the start)
- `"use client"` too high (menu page must be Server Component; verify bundle size)
- WebSocket cleanup (order tracking WS must close on unmount; test with StrictMode)

### Phase 3: Kitchen KDS Panel

**Rationale:** Depends on Consumer panel creating orders. The KDS is the operational core — if chefs miss orders, the product fails. This is the highest real-time density panel and establishes the WebSocket reliability patterns (reconnection, audio alerts) needed before the Delivery panel is built.

**Delivers:** Fully operational kitchen order queue — incoming order stream, state transitions, elapsed-time color coding, audible alerts, dark mode layout.

**Addresses (from FEATURES.md):** All KDS table stakes (P1), including WebSocket order stream, accept/preparing/ready state machine, color-coded urgency timers, audible new-order alert.

**Uses (from STACK.md):** Eden Treaty WebSocket `.subscribe()`, Zustand kitchen store, Tailwind dark mode class variant.

**Implements (from ARCHITECTURE.md):** Kitchen Route Group, `useKitchenWs` hook, full Client Component panel.

**Avoids (from PITFALLS.md):**
- WebSocket reconnection missing (implement exponential backoff + "Reconnecting..." banner — KDS disconnection is silent catastrophic failure)
- WebSocket memory leaks (test mount/unmount cycle; must show exactly 1 WS connection in DevTools)
- Audio alert browser policy (pre-unlock `AudioContext` on first user gesture after page load)
- Optimistic order status without rollback (use `useOptimistic` with rollback on API error)

### Phase 4: Delivery Panel

**Rationale:** Depends on Kitchen KDS having established the "ready" order state (driver pickup only makes sense after kitchen signals readiness). Adds the GPS polling complexity and React Leaflet integration — the only panel requiring `{ ssr: false }` dynamic import and browser geolocation permission.

**Delivers:** Driver workflow — assigned orders list, delivery status updates, GPS location transmission, navigation deep-links.

**Addresses (from FEATURES.md):** All Delivery table stakes (P1): assigned orders list, order detail with addresses, GPS transmission, status updates, navigation deep-link.

**Uses (from STACK.md):** React Leaflet 5 (dynamic import, `{ ssr: false }`), Eden Treaty HTTP POST (GPS coordinates), TanStack Query (orders list).

**Implements (from ARCHITECTURE.md):** Delivery Route Group, `useDeliveryWs` hook, GPS polling with `watchPosition`, map page as Client Component.

**Avoids (from PITFALLS.md):**
- GPS interval memory leak (return `clearInterval`/`watchPosition.clearWatch` from `useEffect`; pause on `visibilitychange`)
- Automatic GPS without user consent (show explicit "Start Delivery" action that activates geolocation)
- GPS sends queuing on disconnect (check `navigator.onLine` before each send)

### Phase 5: Admin Panel

**Rationale:** Admin depends on all other panels producing data — orders from Consumer, kitchen state from KDS, delivery activity from Delivery. It introduces the most new UI libraries (Recharts, TanStack Table) but no new architectural patterns; all WebSocket and data-fetching patterns are already established.

**Delivers:** Operator visibility — orders overview, revenue chart, inventory table with low-stock alerts, menu item availability toggle, activity log.

**Addresses (from FEATURES.md):** All Admin table stakes (P1): orders overview, revenue dashboard, inventory table, low-stock alerts (WebSocket), menu item availability toggle, order cancellation.

**Uses (from STACK.md):** Recharts 3.8 via Shadcn `<ChartContainer>`, TanStack Table 8 via Shadcn `DataTable` recipe, Eden Treaty WebSocket for critical alerts.

**Implements (from ARCHITECTURE.md):** Admin Route Group, `useAdminWs` hook, `<DataTable>` with sorting/filtering, `<ChartContainer>` with Recharts.

**Avoids (from PITFALLS.md):**
- Recharts in Server Components (Admin pages must be `"use client"` or wrap charts in client leaf components)
- Notification fatigue (alert only on critical thresholds — low stock, cancellations — not every order event)

### Phase 6: v1.x Differentiators (Post-Validation)

**Rationale:** These features require validated production data before they are buildable or meaningful — live map needs confirmed GPS reliability, reorder needs a measurable repeat-order rate, analytics need usage history.

**Delivers:** Consumer live delivery map, Consumer order history + one-tap reorder, Admin revenue analytics depth (food cost %, prep time trends), Delivery proof of delivery photo.

**Addresses (from FEATURES.md):** P2 features across all actors.

**Avoids:** Scope creep in v1 — these are explicitly post-launch, triggered by specific production signals.

### Phase Ordering Rationale

- **Foundation before feature code:** All 7 critical pitfalls from PITFALLS.md have their highest impact in Phase 1. Fixing Eden Treaty type inference or the Shadcn/UI CLI after feature code is written costs significantly more than catching it first.
- **Consumer before KDS:** The Consumer panel is the data source for all other panels. KDS has no orders without Consumer.
- **KDS before Delivery:** Delivery pickup confirmation semantics depend on KDS "ready" state. Delivery GPS data also feeds back to Consumer live map (Phase 6), creating a cross-panel dependency.
- **All actors before Admin:** Admin is a read-heavy panel that visualizes data produced by other actors. Building it last means it has real data to display during development.
- **Real-time patterns established early:** The WebSocket hook pattern (Pitfall 2, Pitfall 4) must be correct before Phase 2. All subsequent panels inherit from it.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1 (Eden Treaty cross-repo types):** The cross-repo type import strategy (path alias vs. private npm package) requires validation against the actual backend repository structure before committing to an approach. MEDIUM confidence on this specific pattern.
- **Phase 4 (GPS on mobile web):** Browser `watchPosition` behavior differs significantly across iOS Safari, Android Chrome, and background/foreground states. The 10s interval assumption needs device testing. MEDIUM confidence on delivery driver UX specifics.
- **Phase 1 (proxy.ts vs middleware.ts):** ARCHITECTURE.md uses `middleware.ts` in code examples but STACK.md correctly identifies it as renamed to `proxy.ts` in Next.js 16. The proxy.ts rename needs verification against the actual Next.js 16.1.6 release before Phase 1 implementation. Rename documented at `nextjs.org/docs/messages/middleware-to-proxy`.

Phases with well-documented patterns (skip research-phase):

- **Phase 2 (Consumer Server Component menu):** RSC + Eden Treaty direct call is well-documented in official Elysia + Next.js integration docs.
- **Phase 3 (KDS WebSocket hook pattern):** WebSocket hook lifecycle pattern is thoroughly documented and confirmed by multiple sources.
- **Phase 5 (Admin Recharts + TanStack Table):** Both libraries have official Shadcn/UI recipes; standard Client Component pattern.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Core stack (Next.js 16, React 19, Tailwind 4, Bun) verified via official docs. Eden Treaty cross-repo pattern is MEDIUM — community source, no official monorepo guide. Specific versions confirmed on npm. |
| Features | HIGH (Consumer/KDS/Admin) / MEDIUM (Delivery) | Consumer, KDS, and Admin feature sets verified against industry sources (Baymard, Techryde, Fresh Technology, Databox). Delivery driver UX specifics have fewer authoritative sources. |
| Architecture | HIGH | Route Groups, Server/Client boundaries, WebSocket patterns confirmed via official Next.js and Elysia docs. Vercel WS limitation confirmed via Vercel KB. Zustand App Router pattern MEDIUM (GitHub discussion, not official docs). |
| Pitfalls | HIGH | CVE-2025-29927 confirmed via security advisories. Eden Treaty type inference loss confirmed via GitHub issues. Vercel WS limitation confirmed. Hydration mismatch confirmed via official Zustand discussions. |

**Overall confidence:** HIGH

### Gaps to Address

- **Backend Elysia version:** The exact Elysia version used in the backend (`app-backend-flashshell`) is unknown. This must be confirmed before installing the `elysia` dev dep on the frontend. A version mismatch will silently break all Eden Treaty type inference.
- **Cross-repo type sharing strategy:** The backend may or may not export a type-only package. If not, a path alias strategy requires both repos to be siblings on disk with identical TypeScript path configurations. Confirm backend structure before Phase 1.
- **Proxy.ts vs middleware.ts in practice:** ARCHITECTURE.md code examples still use `middleware.ts` (likely authored against Next.js 15 docs). The file rename to `proxy.ts` is documented for Next.js 16 but a grace period exists. Verify behavior in the actual Next.js 16.1.6 installed version before Phase 1.
- **Backend WebSocket endpoint structure:** The WS hook examples in ARCHITECTURE.md (`api.kitchen.orders.subscribe()`, `api.orders({ id }).subscribe()`) assume specific Elysia route definitions. These paths must match the actual backend before any WS hook is written.
- **Vercel vs alternative deployment:** The architecture assumes Vercel for the frontend. If the frontend is deployed elsewhere (Railway, Fly.io, VPS), the WebSocket constraint may not apply. Confirm deployment target before Phase 1 environment variable setup.

## Sources

### Primary (HIGH confidence)

- [Next.js 16 Official Blog](https://nextjs.org/blog/next-16) — Turbopack default, proxy.ts rename, breaking changes
- [Next.js Upgrading to Version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) — migration guide
- [Next.js Middleware to Proxy](https://nextjs.org/docs/messages/middleware-to-proxy) — proxy.ts pattern
- [Eden Treaty Overview — ElysiaJS](https://elysiajs.com/eden/treaty/overview) — Treaty 2 API, WebSocket `.subscribe()`
- [Eden Treaty WebSocket — ElysiaJS](https://elysiajs.com/eden/treaty/websocket) — WS hook patterns
- [Tailwind v4 — shadcn/ui official](https://ui.shadcn.com/docs/tailwind-v4) — canary CLI, Tailwind 4 compatibility
- [Vercel WebSocket limitations KB](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections) — confirmed WS not supported on serverless
- [CVE-2025-29927 — ProjectDiscovery](https://projectdiscovery.io/blog/nextjs-middleware-authorization-bypass) — middleware auth bypass
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) — RSC/CC boundary rules

### Secondary (MEDIUM confidence)

- [Elysia Monorepo Example — GitHub](https://github.com/SaltyAom/elysia-monorepo-example) — cross-repo type sharing pattern
- [Zustand Next.js App Router patterns — GitHub Discussion #2326](https://github.com/pmndrs/zustand/discussions/2326) — factory + Context pattern
- [Eden Treaty type inference loss — GitHub Issue #215](https://github.com/elysiajs/eden/issues/215) — cross-package boundary issue
- [Kitchen Display System Guide 2026 — Techryde](https://www.techryde.com/blog/kitchen-display-system-guide-2026/) — KDS feature expectations
- [Checkout UX Best Practices 2025 — Baymard Institute](https://baymard.com/blog/current-state-of-checkout-ux) — Consumer checkout features
- [Real-Time Delivery Tracking — Radar.com](https://radar.com/blog/real-time-delivery-tracking-for-food-delivery-apps) — GPS tracking patterns

### Tertiary (LOW confidence)

- WebSearch: "Next.js 16 proxy.ts middleware JWT auth routing" — auth0.com, zignuts.com; supporting but not authoritative
- [Next.js Role-Based Middleware — jigz.dev](https://www.jigz.dev/blogs/how-to-use-middleware-for-role-based-access-control-in-next-js-15-app-router) — community implementation example

---
*Research completed: 2026-03-15*
*Ready for roadmap: yes*
