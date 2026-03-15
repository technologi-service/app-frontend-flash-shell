# Architecture Research

**Domain:** Multi-actor dark kitchen frontend (Next.js 15 App Router)
**Researched:** 2026-03-15
**Confidence:** HIGH (Route Groups, Server/Client boundaries, middleware patterns confirmed via official Next.js docs and community sources) / MEDIUM (WebSocket on Vercel constraint confirmed; Eden Treaty singleton confirmed via official Elysia docs)

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Browser / Client                               │
│                                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │   Consumer   │  │   Kitchen    │  │   Delivery   │  │  Admin   │ │
│  │   (RSC+CC)   │  │  (CC heavy)  │  │  (CC heavy)  │  │  (CC)    │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └────┬─────┘ │
│         │                 │                 │               │        │
│  ┌──────▼─────────────────▼─────────────────▼───────────────▼──────┐ │
│  │              Zustand Stores (per-actor, client-only)             │ │
│  │  cartStore │ sessionStore │ wsStore (connection registry)        │ │
│  └──────────────────────────┬───────────────────────────────────────┘ │
└─────────────────────────────┼─────────────────────────────────────────┘
                              │
┌─────────────────────────────▼─────────────────────────────────────────┐
│                        src/lib/api.ts                                   │
│              Eden Treaty singleton (treaty(BACKEND_URL))               │
│  HTTP (Server Components / Server Actions) + WS (Client Components)   │
└─────────────────────────────┬─────────────────────────────────────────┘
                              │
┌─────────────────────────────▼─────────────────────────────────────────┐
│                  Elysia Backend (external repo)                         │
│              REST endpoints + WebSocket endpoints                       │
└────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| `middleware.ts` | JWT validation → role-based redirect to actor panel | Edge Runtime, reads JWT cookie, redirects to `/(consumer)`, `/(kitchen)`, `/(delivery)`, `/(admin)` |
| `src/lib/api.ts` | Single Eden Treaty client shared across all actors | Module-level singleton, `"use client"` safe when imported in CC, Server-safe for RSC/Server Actions |
| Route Group Layouts | Per-actor layout tree, auth guard, navigation shell | `app/(consumer)/layout.tsx`, etc. — each gets its own `<html>/<body>` if needed |
| Consumer Panel | SEO-optimized menu catalog + cart + order tracking | RSC for menu data; Client Components for cart, checkout, live order status |
| Kitchen Panel (KDS) | Real-time order queue, accept/start/complete actions | Fully Client Component, WebSocket subscription to order stream, sound alerts |
| Delivery Panel | Assigned orders list, GPS polling, map, status updates | Client Components, geolocation API every 10 s, Eden Treaty POST |
| Admin Panel | Financial dashboard, inventory table, critical alerts | Client Components with Recharts + TanStack Table, WS for critical events |
| Zustand stores | Ephemeral client state (cart, session, WS registry) | Created via `createStore` factory, wrapped in Context Provider per Route Group layout |

## Recommended Project Structure

```
src/
├── lib/
│   ├── api.ts                  # Eden Treaty singleton (treaty(process.env.NEXT_PUBLIC_API_URL))
│   └── auth.ts                 # JWT decode helpers (client-safe, no secret)
├── stores/
│   ├── cart.store.ts           # Zustand cart store factory
│   ├── session.store.ts        # Zustand session store factory (role, userId, token)
│   └── ws.store.ts             # WebSocket connection registry (prevents duplicate sockets)
├── hooks/
│   ├── use-order-ws.ts         # useEffect WebSocket hook for order status (Consumer)
│   ├── use-kitchen-ws.ts       # WebSocket hook for incoming orders (Kitchen)
│   ├── use-delivery-ws.ts      # WebSocket hook for delivery events (Delivery)
│   └── use-admin-ws.ts         # WebSocket hook for critical alerts (Admin)
├── components/
│   ├── ui/                     # Shadcn/UI base components (copied, not imported)
│   ├── consumer/               # Consumer-specific components
│   ├── kitchen/                # Kitchen-specific components
│   ├── delivery/               # Delivery-specific components
│   └── admin/                  # Admin-specific components
└── types/
    └── backend.ts              # Re-export of Elysia App type from backend package

app/
├── layout.tsx                  # Root layout — minimal, no actor logic
├── page.tsx                    # Landing / login redirect
├── (auth)/
│   └── login/
│       └── page.tsx            # Single login page, posts to backend, sets JWT cookie
├── (consumer)/
│   ├── layout.tsx              # Consumer shell: navbar, cart sidebar, Providers
│   ├── page.tsx                # Menu catalog (Server Component, SEO)
│   ├── cart/page.tsx
│   └── orders/[id]/page.tsx    # Order tracking (Client Component, WS)
├── (kitchen)/
│   ├── layout.tsx              # KDS shell: dark mode, Providers
│   └── page.tsx                # Order queue (Client Component, WS)
├── (delivery)/
│   ├── layout.tsx              # Delivery shell, Providers
│   ├── page.tsx                # Assigned orders list
│   └── map/page.tsx            # Map + GPS tracking (Client Component)
├── (admin)/
│   ├── layout.tsx              # Admin shell: sidebar nav, Providers
│   ├── page.tsx                # Dashboard (Client Component, charts)
│   ├── inventory/page.tsx      # TanStack Table (Client Component)
│   └── alerts/page.tsx         # Real-time alerts (Client Component, WS)
└── api/
    └── auth/route.ts           # Optional: proxy login to backend (avoids CORS)

middleware.ts                   # JWT role → redirect to correct Route Group
```

### Structure Rationale

- **Route Groups `(consumer)`, `(kitchen)`, `(delivery)`, `(admin)`:** Each group gets an independent layout tree with its own Providers, navigation shell, and color scheme. URLs remain clean (`/`, `/orders/123`, not `/consumer/orders/123`). Each group can set different `runtime` (Node vs Edge), `revalidate`, and security headers independently.
- **`src/lib/api.ts` as singleton:** Eden Treaty's `treaty()` is called once at module load. Client Components import it directly. Server Components and Server Actions also import it — Next.js module bundling keeps server code server-side when the file doesn't contain `"use client"`. For the server-side import to work safely, the `api.ts` must not import any browser-only APIs.
- **`src/stores/` with factory pattern:** Zustand stores are created per render tree via a `createStore()` factory + React Context provider, following the official Zustand Next.js App Router recommendation. This prevents state leaking between users in the server render.
- **`src/hooks/` per actor:** Each real-time domain gets its own hook. Hooks own the WebSocket lifecycle (open, subscribe, cleanup), subscribe to the Eden Treaty WS endpoint, and dispatch to the Zustand store or local state. Co-location of domain logic reduces coupling.

## Architectural Patterns

### Pattern 1: Route Group with Isolated Provider Tree

**What:** Each actor panel (`(consumer)`, `(kitchen)`, etc.) has its own `layout.tsx` that renders a `<Providers>` component, which instantiates the Zustand stores and any other context providers specific to that actor.

**When to use:** Always — in a multi-actor app, stores must never be shared across actor boundaries. A chef's `kitchenStore` must not be visible to a consumer's `cartStore`.

**Trade-offs:** Slightly more boilerplate (one `<Providers>` per route group) in exchange for complete isolation and no accidental state leakage.

**Example:**
```typescript
// app/(kitchen)/layout.tsx
import { KitchenProviders } from "@/components/kitchen/providers"

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  return (
    <KitchenProviders>
      <div className="bg-gray-950 min-h-screen text-white">
        {children}
      </div>
    </KitchenProviders>
  )
}
```

### Pattern 2: Eden Treaty Singleton + "use client" Boundary

**What:** `src/lib/api.ts` exports a single `api` constant (the result of `treaty(BACKEND_URL)`). Server Components call `api.menu.get()` directly (no `useEffect`, no client state). Client Components call the same object but inside `useEffect`, event handlers, or React Query hooks.

**When to use:** For all API calls. The key rule: if you're in an RSC, call `api` directly in the async component body. If you're in a Client Component, call `api` inside hooks or handlers only — never at the top level.

**Trade-offs:** The singleton is module-cached, which means it is shared across requests on the server. This is safe for Eden Treaty because it holds no per-request state (it's a pure function that builds typed fetch calls). If per-request headers (e.g., Authorization) are needed, pass them as options to individual calls rather than configuring the singleton.

**Example:**
```typescript
// src/lib/api.ts — shared by RSC and Client Components
import { treaty } from "@elysiajs/eden"
import type { App } from "@flashshell/backend" // imported from backend package

export const api = treaty<App>(process.env.NEXT_PUBLIC_API_URL!)

// RSC usage (no "use client")
// app/(consumer)/page.tsx
const { data: menu } = await api.menu.get()

// Client Component usage
// src/hooks/use-order-ws.ts
"use client"
export function useOrderWs(orderId: string) {
  useEffect(() => {
    const ws = api.orders({ id: orderId }).subscribe()
    ws.on("message", (data) => { /* update local state */ })
    return () => ws.close()
  }, [orderId])
}
```

### Pattern 3: WebSocket Hook Pattern (Eden Treaty subscribe)

**What:** Each real-time panel gets a custom hook that manages a WebSocket connection lifecycle. The hook opens the WS on mount, dispatches updates to a Zustand store (or local state), and closes cleanly on unmount. The hook is used only in Client Components.

**When to use:** For Kitchen order queue, Consumer order tracking, Delivery status updates, Admin critical alerts. Any component that needs server-pushed updates.

**Trade-offs:** WebSockets on Vercel require the backend to be hosted externally (not on Vercel Functions — they do not support WS). Since the Elysia backend is already in a separate repo and deployed independently, this is compatible. The `treaty().subscribe()` call wraps the native WebSocket API and provides type-safe event data.

**Example:**
```typescript
// src/hooks/use-kitchen-ws.ts
"use client"
import { useEffect } from "react"
import { api } from "@/lib/api"
import { useKitchenStore } from "@/stores/kitchen.store"

export function useKitchenWs() {
  const setOrders = useKitchenStore((s) => s.setOrders)

  useEffect(() => {
    const ws = api.kitchen.orders.subscribe()

    ws.subscribe((message) => {
      if (message.type === "data") {
        setOrders(message.data)
      }
    })

    return () => ws.close()
  }, [setOrders])
}
```

### Pattern 4: Middleware JWT Role Redirect

**What:** `middleware.ts` at the project root intercepts every request, reads the JWT from the cookie, decodes the `role` claim, and redirects to the correct Route Group base path. No page-level auth guards needed.

**When to use:** Always — centralizing auth guards in middleware prevents protected pages from flashing before redirect and keeps page components free of auth logic.

**Trade-offs:** Middleware runs on the Edge Runtime by default, so JWT verification must use the Web Crypto API (or `jose` library) rather than `jsonwebtoken` (Node-only). If the backend includes the role in the JWT payload (not just the signature), you can decode without verifying (since the backend owns the signing key and the frontend trusts it). Verifying in middleware adds security depth.

**Example:**
```typescript
// middleware.ts
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtDecode } from "jwt-decode" // lightweight, no Node APIs

const ROLE_PATHS: Record<string, string> = {
  consumer: "/",
  chef: "/kitchen",
  delivery: "/delivery",
  admin: "/admin",
}

export function middleware(request: NextRequest) {
  const token = request.cookies.get("session")?.value
  if (!token) return NextResponse.redirect(new URL("/login", request.url))

  const { role } = jwtDecode<{ role: string }>(token)
  const destination = ROLE_PATHS[role]
  if (!destination) return NextResponse.redirect(new URL("/login", request.url))

  // Only redirect if user is on wrong panel
  const isOnCorrectPanel = request.nextUrl.pathname.startsWith(destination)
  if (!isOnCorrectPanel) {
    return NextResponse.redirect(new URL(destination, request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!login|_next|api|favicon).*)"],
}
```

## Data Flow

### Request Flow — Consumer Menu (Server Component, SEO)

```
Browser GET /
    ↓
Next.js Server renders app/(consumer)/page.tsx (RSC, no "use client")
    ↓
RSC calls api.menu.get() — Eden Treaty HTTP request to Elysia backend
    ↓
Elysia returns typed MenuItems[]
    ↓
RSC renders <MenuGrid items={...} /> — HTML streamed to browser
    ↓
No JS needed for initial render — SEO-complete HTML in response
```

### Request Flow — Kitchen Real-Time (Client Component, WebSocket)

```
Browser loads app/(kitchen)/page.tsx
    ↓
KitchenLayout renders <KitchenProviders> → mounts Zustand store
    ↓
<OrderQueue /> (Client Component) mounts
    ↓
useKitchenWs() opens WebSocket via api.kitchen.orders.subscribe()
    ↓
Elysia backend pushes OrderEvent on WS
    ↓
ws.subscribe() receives typed data
    ↓
setOrders(data) → Zustand store updates
    ↓
React re-renders <OrderCard /> components
    ↓
Browser plays sound alert + highlights new card
```

### Request Flow — Delivery GPS Polling

```
Browser loads app/(delivery)/map/page.tsx
    ↓
useGeolocation() watches navigator.geolocation (browser API)
    ↓
Every 10 seconds: api.delivery.location.post({ lat, lng, orderId })
    ↓
Eden Treaty sends typed POST to Elysia backend
    ↓
Backend updates order location, broadcasts to Consumer's WS
    ↓
Consumer sees courier moving on their tracking view
```

### State Management Flow

```
Zustand Store (per actor, per route group)
    |
    ├── Initialized by: <Providers> in Route Group layout
    ├── Updated by: WebSocket hooks (real-time events)
    ├── Updated by: User actions (cart mutations, status changes)
    └── Read by: Presentational Client Components via useStore()

Server Components read data directly from Eden Treaty (no store involvement)
Server Actions write data via Eden Treaty (no store involvement)
```

### Key Data Flows

1. **Order lifecycle:** Consumer submits order → Elysia creates order → WS event broadcast to Kitchen panel → Chef accepts → WS event to Consumer tracker + Delivery panel → Delivery picks up → GPS polling → Consumer sees live location → Delivery marks complete → WS event closes all subscriptions.

2. **Auth flow:** Login page POSTs credentials to `api.auth.login.post()` → Elysia returns JWT (role + userId) → frontend sets cookie → middleware reads cookie on next request → redirects to correct Route Group.

3. **Consumer menu rendering:** RSC fetches menu at request time (or with `use cache` for catalog) → renders static HTML → client-side hydration activates cart interactivity only (no full page re-render).

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k users | Current architecture is appropriate — single Elysia backend, one Next.js deployment on Vercel, no caching layer needed |
| 1k-10k users | Add `use cache` to Consumer menu RSC with `revalidate` strategy; consider CDN for static menu assets; backend may need WS horizontal scaling |
| 10k+ users | Menu catalog → static generation with ISR; WS backend needs sticky sessions or pub/sub relay (Redis); consider splitting Admin into a separate Next.js app |

### Scaling Priorities

1. **First bottleneck:** WebSocket backend (Elysia) — a single Node process handles all WS connections. Add a WS relay (Redis pub/sub) before 1k concurrent connections.
2. **Second bottleneck:** Consumer menu fetching — move to `use cache` RSC or ISR. Menu data is read-heavy and rarely changes.

## Anti-Patterns

### Anti-Pattern 1: Importing Eden Treaty Client in Server Components with "use client"

**What people do:** Add `"use client"` to `src/lib/api.ts` to make it "work everywhere."

**Why it's wrong:** Marking `api.ts` as a client module sends the entire Eden Treaty bundle — including any backend type imports — to the browser. It also prevents Server Components from using the client via direct async calls.

**Do this instead:** Keep `api.ts` as a plain module (no directive). Import it in both Server Components (async body) and Client Components (hooks/handlers). Next.js module bundling correctly tree-shakes it for each context.

### Anti-Pattern 2: Global Zustand Store Shared Across Route Groups

**What people do:** Create a single global `useStore()` in `src/stores/index.ts` and import it anywhere.

**Why it's wrong:** In Next.js App Router with SSR, a module-level Zustand store is shared across all requests (same Node process), causing state leakage between different user sessions. A chef's order state could bleed into a consumer's view.

**Do this instead:** Use the `createStore` factory + React Context pattern per Route Group layout. Each actor layout instantiates a fresh store for that render tree.

### Anti-Pattern 3: WebSocket in Server Components

**What people do:** Try to open a WebSocket connection inside an RSC or Server Action.

**Why it's wrong:** Server Components render once and stream HTML. They cannot maintain a persistent connection or listen to events. WebSockets require a long-lived client-side process.

**Do this instead:** Mark any WebSocket-using component with `"use client"`. Keep the RSC shell for initial static data (layout, skeleton, cached data) and mount the WS-consuming Client Component as a child.

### Anti-Pattern 4: Opening WebSocket Connections on Vercel Serverless Functions

**What people do:** Try to proxy or relay WebSocket messages through a Next.js API route (`app/api/ws/route.ts`).

**Why it's wrong:** Vercel Serverless Functions (and even Fluid Compute) do not support persistent WebSocket connections. Functions terminate after max execution time. WebSocket connections from the browser must go directly to the Elysia backend URL.

**Do this instead:** Point Eden Treaty WebSocket calls directly at the external Elysia backend URL (`NEXT_PUBLIC_API_URL`). The browser opens the WS directly to the backend — Next.js is not in the WS path at all.

### Anti-Pattern 5: Fetching Menu Data in a Client Component on Mount

**What people do:** Build the Consumer menu as a Client Component with `useEffect(() => { fetch('/api/menu') }, [])`.

**Why it's wrong:** Destroys SEO — search crawlers receive an empty shell. Also causes a loading flash on every visit.

**Do this instead:** Build the menu page as an RSC (`async function Page()`), call `api.menu.get()` directly in the component body, and render HTML server-side. Only the cart interaction layer needs to be a Client Component.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Elysia Backend (HTTP) | Eden Treaty `treaty()` singleton in `src/lib/api.ts`, called from RSC or Client hooks | Backend URL via `NEXT_PUBLIC_API_URL`; must be public (accessible from browser for WS) |
| Elysia Backend (WebSocket) | Eden Treaty `.subscribe()` in `"use client"` hooks | Browser connects directly to backend WS URL — does NOT go through Next.js |
| Browser Geolocation API | `navigator.geolocation.watchPosition()` in Delivery panel Client Component | Must be inside `useEffect`, request permission before mounting map |
| Maps (Delivery panel) | React Leaflet or Mapbox GL JS (Client Component only) | Requires `"use client"` — these libraries use browser APIs |
| Recharts (Admin) | Client Component only — requires DOM APIs | Wrap chart containers in `"use client"` boundary |
| TanStack Table (Admin) | Client Component | Filtering, sorting state is client-side; initial data can be server-fetched |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| RSC Layout → Client Component | Props only (serializable data) | Cannot pass functions, class instances, or non-serializable objects from RSC to CC |
| Route Group A → Route Group B | None (intentional isolation) | Actor panels should not communicate. Cross-panel updates happen through backend WS events |
| Client Component → Zustand Store | Direct hook calls (`useStore()`) | Store must be in same Provider tree (same Route Group layout) |
| Middleware → Route Group | HTTP redirect (NextResponse.redirect) | Middleware cannot inject props into pages — only controls routing |
| Eden Treaty (server) → Backend | HTTP over `NEXT_PUBLIC_API_URL` | Runs during RSC render, in Node runtime on Vercel |
| Eden Treaty (client) → Backend | HTTP/WS over `NEXT_PUBLIC_API_URL` | Runs in browser; CORS must be enabled on Elysia backend |

## Build Order Implications

The dependency graph implies this construction sequence:

1. **Foundation first:** `middleware.ts` + `src/lib/api.ts` + Zustand store factories + Route Group scaffolding. Nothing else works without these.

2. **Auth flow second:** Login page + JWT cookie handling. Required before any actor panel can be tested end-to-end.

3. **Consumer panel third:** Highest value, has both RSC and WS patterns — establishing these patterns correctly sets the template for other panels. Menu RSC proves the server-side Eden Treaty path; order tracking WS proves the real-time path.

4. **Kitchen panel fourth:** Depends on orders created by Consumer. Pure Client Component panel — simpler architecture, high real-time density.

5. **Delivery panel fifth:** Depends on orders accepted by Kitchen. Adds geolocation complexity.

6. **Admin panel last:** Depends on all other panels producing data. No new architectural patterns — uses established WS + Client Component patterns with different UI libraries (Recharts, TanStack Table).

## Sources

- [Next.js App Router Route Groups — Official Docs](https://nextjs.org/docs/app/getting-started/route-handlers-and-middleware) — HIGH confidence
- [Next.js Server and Client Components — Official Docs](https://nextjs.org/docs/app/getting-started/server-and-client-components) — HIGH confidence
- [Eden Treaty WebSocket — Official Elysia Docs](https://elysiajs.com/eden/treaty/websocket) — HIGH confidence
- [Eden Treaty Overview](https://elysiajs.com/eden/treaty/overview) — HIGH confidence
- [Vercel: Do Serverless Functions support WebSocket?](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections) — HIGH confidence (confirmed: WebSockets NOT supported on Vercel Functions)
- [Zustand Next.js App Router patterns — GitHub Discussion](https://github.com/pmndrs/zustand/discussions/2326) — MEDIUM confidence
- [Next.js Role-Based Middleware — Community Pattern](https://www.jigz.dev/blogs/how-to-use-middleware-for-role-based-access-control-in-next-js-15-app-router) — MEDIUM confidence
- [ElysiaJS with Next.js and React Query — Community Article](https://reetesh.in/blog/elysiajs-with-next.js-and-react-query) — MEDIUM confidence
- [Next.js Production-Ready App Router Architecture](https://dev.to/yukionishi1129/building-a-production-ready-nextjs-app-router-architecture-a-complete-playbook-3f3h) — MEDIUM confidence

---
*Architecture research for: FlashShell — multi-actor dark kitchen frontend (Next.js 15 App Router)*
*Researched: 2026-03-15*
