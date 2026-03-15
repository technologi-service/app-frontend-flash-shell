# Stack Research

**Domain:** Next.js 16 multi-actor frontend — dark kitchen platform (4 actors: Consumer, Kitchen, Delivery, Admin)
**Researched:** 2026-03-15
**Confidence:** HIGH (core stack verified via official docs and npm; MEDIUM on Eden Treaty cross-repo pattern, see notes)

---

## Current Project Baseline (Already Installed)

The project was scaffolded with Create Next App. These are locked constraints — do not change:

| Technology | Version | Notes |
|------------|---------|-------|
| Next.js | 16.1.6 | App Router. Turbopack is now the **default** bundler (stable since 16.0). Breaking change: `middleware.ts` → `proxy.ts`. |
| React | 19.2.3 | View Transitions, `useEffectEvent`, Activity API included. |
| TypeScript | ^5 | Strict mode enabled. |
| Tailwind CSS | ^4 | CSS-first config (no `tailwind.config.js`). All config lives in `globals.css` via `@theme`. |
| Bun | (runtime) | Package manager and runtime. |

---

## Recommended Stack

### Core Framework & API Layer

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `@elysiajs/eden` | ^1.4.8 | End-to-end type-safe API client (Treaty 2) | The **only** way to achieve compile-time contract safety against the Elysia backend without code generation. If the backend changes a route signature, TypeScript compilation fails immediately — no runtime surprises. Treaty 2 (the current default export as `treaty`) is the stable API; Treaty 1 (`edenTreaty`) is legacy. Also handles WebSocket `.subscribe()` with full type inference. |
| `elysia` | Must match backend version | Dev-only: required by TypeScript to infer `App` type | Eden's type inference derives from Elysia's internal utility types. The `elysia` package must be installed on the frontend (dev dep) at the **same version** used in the backend, even though no Elysia server code runs in the frontend. Version mismatch = broken types. |

### UI Component Layer

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `shadcn/ui` (CLI) | canary | Component library | Not a package — components are copied into the repo (no external dep). The `canary` CLI generates components already updated for Tailwind 4 and React 19 (HSL → OKLCH colors, `tw-animate-css` replacing `tailwindcss-animate`, `data-slot` attributes, `forwardRef` removed). Use `npx shadcn@canary init` for all new projects on Tailwind 4. |
| `tw-animate-css` | ^1.x | CSS animations for Shadcn components | Replaces `tailwindcss-animate` in Tailwind 4 projects. Installed automatically by the canary CLI. |
| `lucide-react` | ^0.x (latest) | Icon set | Default icon library bundled with Shadcn/UI. Consistent with generated component code. |

### State Management

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `zustand` | ^5.0.11 | Client-side global state (cart, session, WebSocket connection status) | v5 drops `use-sync-external-store` shim (uses React 19 native), cuts bundle size, requires React ≥18. The cart (Consumer) and auth session (all actors) are the only true global state in this app — Zustand's minimal API is sufficient. No Redux overhead. **Critical pattern for App Router**: wrap store in a React Context provider (`StoreProvider`) to avoid shared state across server requests (SSR isolation). |

### Data Fetching

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `@tanstack/react-query` | ^5.x | Client-side async state for Eden Treaty calls | Eden Treaty returns typed fetch promises — React Query wraps them with caching, loading/error states, and background refetching. The combination is `useQuery(() => api.menu.get())`. Works in Client Components with App Router's `Suspense` streaming. **Note**: TanStack Query v5 requires `'use client'` components; Server Components use direct `await` with Eden Treaty instead. |

### Tables & Data Display

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `@tanstack/react-table` | ^8.x | Admin inventory table (sorting, filtering, pagination) | Industry standard for headless React tables. v8 (current stable) works as a Client Component (`useReactTable` hook). Shadcn/UI ships a `DataTable` component recipe built on top of it — use that recipe as the starting point for the Admin panel table to avoid rebuilding column definitions from scratch. |

### Charts & Visualization

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `recharts` | ^3.8.0 | Admin financial dashboard charts | v3.8 fully supports React 19 (peer dep updated). Recharts is the default chart library in Shadcn/UI's `chart` component. Use Shadcn's chart component wrapper to get consistent theming via CSS variables rather than hardcoded colors — this is critical for dark mode on the Kitchen panel. |

### Maps & Geolocation (Delivery Panel)

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `react-leaflet` | ^5.0.0 | Delivery GPS map | v5 requires React 19 as peer dep — it is the only major map library with an explicit React 19 peer dep requirement satisfied at this time. No API key required (unlike Mapbox), uses free OpenStreetMap tiles. **Required pattern**: dynamic import with `{ ssr: false }` because Leaflet references `window` on import and will crash during SSR. |
| `leaflet` | ^1.9.x | Underlying map engine | Peer dep of `react-leaflet`. Must also install `@types/leaflet` for TypeScript. |

### Auth Routing

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `jose` | ^5.x | JWT decode in `proxy.ts` | Edge-compatible, no external runtime dependencies. Used to read the `role` claim from the JWT cookie issued by the Elysia backend. **Do not validate the JWT** in `proxy.ts` — only decode and check `role` for redirect. Full verification happens server-side in the backend. `jose` is the official Next.js recommendation for JWT operations in the proxy/middleware layer. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| `bun` | Package manager + runtime | Already configured. Use `bun add` / `bun add -d` for all installs. |
| Turbopack | Default bundler (Next.js 16) | No configuration needed — it's the default. If any Webpack plugin breaks the build, add `--webpack` flag temporarily while migrating. |
| ESLint 9 | Linting | Already configured via `eslint-config-next`. Flat config format (`eslint.config.mjs`). |
| `@types/leaflet` | Type definitions for Leaflet | Required alongside `react-leaflet` for TypeScript support. |

---

## Installation

```bash
# API Client — install elysia at the SAME version as the backend
bun add @elysiajs/eden
bun add -d elysia@<backend-version>

# State & Data Fetching
bun add zustand @tanstack/react-query

# Tables
bun add @tanstack/react-table

# Charts
bun add recharts

# Maps
bun add react-leaflet leaflet
bun add -d @types/leaflet

# Auth JWT decode
bun add jose

# Shadcn/UI — use canary CLI for Tailwind 4 compatibility
bunx shadcn@canary init
# Then add components as needed:
# bunx shadcn@canary add button card table chart ...

# Animations (auto-installed by Shadcn canary, verify)
bun add tw-animate-css
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Eden Treaty | `fetch` / `axios` | Never in this project. The entire value proposition is type-safety from backend to frontend. Direct fetch loses the contract. |
| Eden Treaty | `openapi-typescript` + `openapi-fetch` | If the backend exposed an OpenAPI spec, this would be the alternative. Elysia can generate OpenAPI specs, but Eden Treaty is more direct and has zero code-gen step. |
| TanStack Query | SWR | SWR is simpler but v2 has lagged on React 19/Suspense streaming support. TanStack Query v5 is the community standard in 2025 for App Router projects with complex server state. |
| Zustand | Jotai | Jotai is atomic and excellent, but the project has two specific shared state domains (cart + session). Zustand's slice pattern maps more naturally to these two domains without the overhead of atom graphs. |
| Zustand | Redux Toolkit | Overkill. RTK is appropriate when state transitions are complex enough to warrant reducers + devtools. A shopping cart and a JWT session are not that. |
| react-leaflet | react-map-gl (Mapbox) | Use Mapbox if turn-by-turn navigation, satellite imagery, or advanced vector tiles are required. For "show driver location on map," Leaflet is sufficient and has zero API key cost. |
| react-leaflet | Google Maps React | Billing risk: Google Maps JS API charges per load after free tier. For a dark kitchen with potentially high KDS/delivery refreshes, this is a cost liability. |
| Recharts (via Shadcn chart) | Victory / nivo | Use nivo for highly complex animated charts. Recharts integrates directly with Shadcn's `<ChartContainer>` and CSS variable theming — changing to nivo would require rebuilding the theme bridge. |
| `jose` | `jsonwebtoken` | `jsonwebtoken` is Node.js-only and cannot run in the proxy/middleware layer. `jose` is the correct Edge-compatible choice. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `edenTreaty` (Treaty 1) | Legacy API, deprecated in `@elysiajs/eden` v1.x. Still present for compatibility but lacks Treaty 2 features (better error handling, WebSocket improvements). | `treaty` (Treaty 2) — the default named export. |
| `middleware.ts` | Renamed to `proxy.ts` in Next.js 16. Running `middleware.ts` will still work during a grace period but triggers deprecation warnings and will break in a future release. | `proxy.ts` in project root or `src/`. |
| `tailwindcss-animate` | Deprecated in Tailwind 4 Shadcn projects. The Shadcn canary CLI installs `tw-animate-css` instead. | `tw-animate-css` |
| `tailwind.config.js` | Tailwind 4 uses CSS-first config. A `tailwind.config.js` file is not processed in v4. | `@theme` directives in `app/globals.css` |
| `socket.io-client` | Adds a full Socket.IO protocol layer on top of WebSockets. The Elysia backend exposes **native** WebSockets via Eden Treaty's `.subscribe()`. Socket.IO client will not speak the same protocol. | Eden Treaty `.subscribe()` on WS endpoints. |
| `next-auth` / `auth.js` | The backend handles authentication entirely. The frontend only consumes the JWT issued by Elysia. Adding NextAuth creates a second auth layer that conflicts with the backend's JWT issuance. | `jose` for JWT decode in `proxy.ts`; Eden Treaty for the login endpoint call. |
| `@tanstack/react-table` in Server Components | `useReactTable` is a hook — hooks require Client Components. Wrapping the table in a Server Component directly will throw. | Mark table wrapper as `'use client'`; fetch data in a parent Server Component and pass as props. |

---

## Stack Patterns by Actor

**Consumer Panel (SEO-critical, public-facing):**
- Menu catalog: Server Component (`async` function, direct `await` of Eden Treaty call — no React Query)
- Cart: Client Component + Zustand slice (persisted to `localStorage`)
- Order status tracking: Client Component + Eden Treaty WebSocket `.subscribe()`

**Kitchen KDS (real-time, internal, dark mode):**
- All components: Client Components (live data, no SEO requirement)
- Incoming orders: Eden Treaty WebSocket `.subscribe()` — the hook lives in a Zustand slice that other components subscribe to
- Sound alerts: `new Audio()` in a `useEffect` triggered by Zustand state change
- Dark mode: Shadcn's `dark` class variant; set `<html class="dark">` in the Kitchen layout

**Delivery Panel (GPS, mobile-first):**
- Map: `react-leaflet` with `dynamic(() => import(...), { ssr: false })`
- GPS polling: `setInterval` (10s) inside a `useEffect` sending coords via Eden Treaty HTTP call
- Order list: React Query + Eden Treaty (standard HTTP)

**Admin Panel (dashboards, tables):**
- Charts: Shadcn `<ChartContainer>` wrapping Recharts `<LineChart>` / `<BarChart>`
- Inventory table: Shadcn `DataTable` recipe + `@tanstack/react-table`
- Real-time alerts: Eden Treaty WebSocket `.subscribe()` feeding a Zustand notification slice

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `@elysiajs/eden@^1.4.8` | `elysia@^1.x` (must match backend) | TypeScript will silently fall back to `any` if versions diverge. Pin the dev dep to the exact backend version. |
| `react-leaflet@^5.0.0` | `react@^19`, `leaflet@^1.9.x` | v5 is the first version with React 19 as required peer dep. Do not use v4 with React 19 — it will produce type errors and potential runtime issues. |
| `recharts@^3.8.0` | `react@^19` | v3.8 declares React 19 as compatible peer dep. Earlier v3.x may show peer dep warnings with React 19. |
| `zustand@^5.0.11` | `react@^19` (requires ≥18) | v5 dropped the `use-sync-external-store` shim; relies on React 18's `useSyncExternalStore` natively, which is also in React 19. |
| `shadcn@canary` (CLI) | Tailwind 4, React 19, Next.js 16 | The `stable` shadcn CLI generates Tailwind 3 components. **Always use `canary` on this project.** |
| `tw-animate-css` | Tailwind 4 | Replaces `tailwindcss-animate` which has Tailwind 3 assumptions. |
| `jose@^5.x` | Next.js 16 `proxy.ts` (Node.js runtime) | jose v5 is Edge-compatible. Note: Next.js 16 `proxy.ts` runs on the **Node.js runtime** (Edge is not supported in proxy). Either runtime works for jose v5. |
| `@tanstack/react-query@^5.x` | React 19 | v5.40.0+ supports dehydrating pending queries for streaming — use this for Suspense boundaries in the Admin panel. |

---

## Critical Setup Notes

### Eden Treaty with External Backend (Separate Repo)

The backend lives in a separate repository. There are two valid strategies:

**Option A — Type package (recommended for long-term):**
The backend publishes a private npm package (or uses a local path dep) exporting only:
```ts
export type { App } from './src/index'  // Elysia App type
```
The frontend installs it: `bun add -d @flashshell/backend-types@<version>`. This decouples type import from the backend source tree.

**Option B — Direct path import (acceptable for early development):**
Configure `tsconfig.json` `paths` to point to the backend source:
```json
"@backend/*": ["../app-backend-flashshell/src/*"]
```
Then import: `import type { App } from '@backend/index'`. This requires both repos to be siblings on disk. The frontend never bundles backend code — only the `App` type is used, which is erased at compile time.

**Both options require:** `elysia` installed as a dev dep at the same version as the backend, because Eden uses Elysia's internal generics.

### Zustand SSR Isolation Pattern

Zustand stores are module-level singletons. In App Router, a single Node process serves many users — a global singleton leaks state between requests. **Required pattern:**

```ts
// src/lib/stores/cart-store.ts
import { createStore } from 'zustand'
export const createCartStore = () => createStore(...)  // factory, not singleton

// src/components/providers/store-provider.tsx
'use client'
const StoreContext = createContext(null)
export function StoreProvider({ children }) {
  const storeRef = useRef(createCartStore())
  return <StoreContext.Provider value={storeRef.current}>{children}</StoreContext.Provider>
}
```

Mount `<StoreProvider>` in each actor's root layout (not the global root layout) to scope stores to each panel.

### proxy.ts for Role-Based Routing

Replace `middleware.ts` with `proxy.ts`. Decode (not verify) the JWT to read the `role` claim and redirect to the appropriate panel:

```ts
// proxy.ts
import { jwtDecrypt } from 'jose'  // or jwtVerify if public key is available
// Read role from cookie → redirect to /(consumer|kitchen|delivery|admin)
```

Validation happens in the Elysia backend. The proxy only needs to read the `role` claim to route the user.

---

## Sources

- [Eden Treaty Overview — ElysiaJS](https://elysiajs.com/eden/treaty/overview) — Treaty 2 API, WebSocket support
- [Eden Installation — ElysiaJS](https://elysiajs.com/eden/installation) — version requirements, TypeScript minimum
- [Eden Treaty WebSocket — ElysiaJS](https://elysiajs.com/eden/treaty/websocket) — `.subscribe()` pattern
- [@elysiajs/eden on npm](https://www.npmjs.com/package/@elysiajs/eden) — version 1.4.8 confirmed current
- [Tailwind v4 — shadcn/ui](https://ui.shadcn.com/docs/tailwind-v4) — HIGH confidence, official docs
- [shadcn/ui Installation — Next.js](https://ui.shadcn.com/docs/installation/next) — canary CLI for Tailwind 4
- [Next.js 16 — Official Blog](https://nextjs.org/blog/next-16) — Turbopack default, proxy.ts, breaking changes
- [Next.js 16.1 — Official Blog](https://nextjs.org/blog/next-16-1) — patch release notes
- [Upgrading to Version 16 — Next.js Docs](https://nextjs.org/docs/app/guides/upgrading/version-16) — migration guide
- [Renaming Middleware to Proxy — Next.js Docs](https://nextjs.org/docs/messages/middleware-to-proxy) — proxy.ts pattern
- [Announcing Zustand v5 — Poimandres](https://pmnd.rs/blog/announcing-zustand-v5) — v5 changes, React 18+ requirement
- [zustand on npm](https://www.npmjs.com/package/zustand) — version 5.0.11 confirmed current
- [recharts on npm / GitHub Releases](https://github.com/recharts/recharts/releases) — v3.8.0 React 19 support
- [react-leaflet Installation](https://react-leaflet.js.org/docs/start-installation/) — v5 React 19 peer dep
- [TanStack Query Advanced SSR](https://tanstack.com/query/v5/docs/react/guides/advanced-ssr) — Suspense streaming with App Router
- [Next.js Authentication Guide](https://nextjs.org/docs/app/guides/authentication) — jose recommendation for middleware/proxy
- [Elysia Monorepo Example — GitHub](https://github.com/SaltyAom/elysia-monorepo-example) — cross-repo type sharing pattern (MEDIUM confidence — community source)
- WebSearch: "Next.js 16 proxy.ts middleware JWT auth routing" — auth0.com blog, zignuts.com (MEDIUM confidence)

---

*Stack research for: Next.js 16 multi-actor dark kitchen frontend (FlashShell)*
*Researched: 2026-03-15*
