# Phase 1: Foundation - Research

**Researched:** 2026-03-16
**Domain:** Next.js 16 App Router scaffolding, Eden Treaty, Better Auth, Shadcn/UI Tailwind 4, Zustand, WebSocket patterns
**Confidence:** HIGH (all core findings verified against official docs or live backend code)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Auth Routing**
- Login page included in Phase 1 — a single `/login` form shared by all actors
- Unauthenticated users land on consumer menu (`/`) as public page — no auth required to browse
- Auth triggered only when user action requires it (e.g. placing an order — Phase 2)
- After login, proxy.ts reads role and auto-redirects:
  - `consumer` / `customer` → `/`
  - `kitchen` / `chef` → `/kitchen`
  - `delivery` → `/delivery`
  - `admin` → `/admin`

**Directory Layout**
- Create `src/` alongside `app/` — shared code in `src/`, routing in `app/`
- Structure:
  ```
  app/
    (consumer)/
    (kitchen)/
    (delivery)/
    (admin)/
    layout.tsx
  src/
    lib/
      api.ts         ← Eden Treaty client
    hooks/
      useWebSocket.ts
    components/
      ui/            ← Shadcn components
  ```
- Update `tsconfig.json` path alias: `@/*` → `./src/*`

### Claude's Discretion

- Backend type contract strategy: path alias to backend repo, private npm package, or local stub
- Shadcn/UI color palette (zinc recommended) and dark mode strategy (class-based recommended)
- Exact `proxy.ts` implementation details (JWT decode library, how to get role for redirect)
- Zustand store structure — shape of cart and session stores

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FOUND-01 | Eden Treaty client configured in `src/lib/api.ts` with backend `App` type imported | Eden Treaty setup, cross-repo path alias strategy below |
| FOUND-02 | Shared backend type produces compile errors for nonexistent routes/fields (smoke test) | Eden Treaty type inference mechanics, elysia devDep version matching |
| FOUND-03 | Auth routing via `proxy.ts` decodes JWT/session and redirects to correct Route Group | proxy.ts API (Next.js 16), Better Auth `getSessionCookie` + `auth.api.getSession` pattern |
| FOUND-04 | Route Groups `(consumer)`, `(kitchen)`, `(delivery)`, `(admin)` scaffolded with layouts and isolated Providers | Next.js Route Group conventions, layout nesting |
| FOUND-05 | Shadcn/UI installed on Tailwind 4 (canary CLI), base components render without errors | `bunx shadcn@canary init`, Tailwind 4 CSS var setup |
| FOUND-06 | WebSocket hook with correct cleanup in `useEffect` — no memory leaks in StrictMode | useRef singleton pattern, cleanup return, StrictMode double-invoke behavior |
| FOUND-07 | Env vars for backend URL and WebSocket URL configured for local dev and Vercel preview | `NEXT_PUBLIC_*` convention, `.env.local` and Vercel UI settings |
</phase_requirements>

---

## Summary

This phase establishes the shared technical foundation for all four actor panels (Consumer, Kitchen, Delivery, Admin). The five primary technical domains are: (1) Next.js 16 proxy.ts auth routing with Better Auth session cookies, (2) Eden Treaty end-to-end type safety with the backend that lives in an adjacent local repository, (3) Shadcn/UI installation on Tailwind 4 using the canary CLI, (4) Zustand stores for cart and session state, and (5) a WebSocket base hook pattern that survives React StrictMode without leaking connections.

Two previously-flagged blockers are now resolved by direct inspection. The backend (`app-api-flashshell`) uses **Elysia 1.4.27** and **Better Auth 1.5.5** — not raw JWT. The frontend's proxy.ts must use Better Auth's `getSessionCookie()` helper for optimistic checks and `auth.api.getSession()` for full role resolution. The backend repository lives at a known local path (`../app-api-flashshell`), enabling a TypeScript path alias pointing at the backend's `src/index.ts` export — **no private npm package needed** during parallel development. The proxy.ts filename change in Next.js 16 is confirmed: `middleware.ts` is deprecated and the function export must be named `proxy`.

**Primary recommendation:** Use `proxy.ts` (not `middleware.ts`), call `auth.api.getSession()` from the Better Auth frontend client for role-based redirects, pin `elysia` devDep to exactly `1.4.27` to match the backend, and install Shadcn/UI with `bunx shadcn@canary init --style default --base-color zinc --css-variables`.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.1.6 | App Router framework | Already installed; proxy.ts auth routing |
| react | 19.2.3 | Component runtime | Already installed |
| elysia | 1.4.27 | Backend type source (devDep only) | Must match backend exactly for Eden Treaty inference |
| @elysiajs/eden | latest (^1.4) | HTTP + WS client | Official Eden Treaty package |
| better-auth | ^1.5.5 | Frontend auth session client | Matches backend; provides `getSessionCookie()`, `createAuthClient()` |
| zustand | ^5.0 | Cart and session state | Lightweight, Server-Component-safe with proper provider pattern |
| jose | ^5.0 | JWT decode utility (if needed beyond Better Auth) | Node.js-compatible, used by Next.js auth guide |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tailwindcss | ^4 | Styling (already installed) | All components |
| shadcn/ui (CLI) | canary | Component scaffolding | `bunx shadcn@canary init` — required for Tailwind 4 |
| lucide-react | shadcn default | Icons | Installed by shadcn automatically |
| server-only | latest | Guard server-only modules | `src/lib/session.ts`, `src/lib/dal.ts` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Better Auth `auth.api.getSession()` in proxy.ts | Raw `jwtVerify` with jose | Better Auth manages sessions in DB, not pure JWTs — raw decode will not contain role without full session lookup |
| Path alias to local backend repo | Private npm package | npm package requires publish step; local alias works during parallel dev; switch to npm later |
| zustand with provider pattern | React Context | Zustand avoids provider hell and SSR hydration issues with the right pattern |

**Installation:**
```bash
# Eden Treaty
bun add @elysiajs/eden
bun add -D elysia@1.4.27

# Better Auth frontend client
bun add better-auth

# Zustand
bun add zustand

# Jose (for raw JWT decode, if needed in proxy.ts fallback)
bun add jose

# server-only guard
bun add server-only

# Shadcn/UI (canary required for Tailwind 4)
bunx shadcn@canary init
```

---

## Architecture Patterns

### Recommended Project Structure

```
app/
  (consumer)/
    layout.tsx          ← ConsumerProviders wrapper
    page.tsx            ← public menu (Server Component)
  (kitchen)/
    layout.tsx          ← KitchenProviders, forced dark mode
    page.tsx
  (delivery)/
    layout.tsx          ← DeliveryProviders
    page.tsx
  (admin)/
    layout.tsx          ← AdminProviders
    page.tsx
  login/
    page.tsx            ← shared login form
  layout.tsx            ← root layout, Geist fonts, minimal globals
  globals.css           ← Tailwind 4 + Shadcn/UI CSS vars
proxy.ts                ← auth routing (NOT middleware.ts)
src/
  lib/
    api.ts              ← Eden Treaty client (single export)
    auth.ts             ← Better Auth frontend client
    session.ts          ← encrypt/decrypt helpers (server-only)
  hooks/
    useWebSocket.ts     ← base WS hook (useRef singleton)
  components/
    ui/                 ← Shadcn components
  stores/
    cart.ts             ← Zustand cart store
    session.ts          ← Zustand client session store
tsconfig.json           ← @/* → ./src/*, @backend/* → ../app-api-flashshell/src/*
```

### Pattern 1: proxy.ts Auth Routing (Next.js 16)

**What:** Runs before every request; reads Better Auth session cookie; redirects by role.
**When to use:** All routes except static assets and `_next/*`.

```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
// Source: https://better-auth.com/docs/integrations/next
import { NextRequest, NextResponse } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'
import { auth } from '@/lib/auth'

const PUBLIC_ROUTES = ['/', '/login']
const ROLE_REDIRECTS: Record<string, string> = {
  customer:  '/',
  chef:      '/kitchen',
  delivery:  '/delivery',
  admin:     '/admin',
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Fast optimistic check — no DB call
  const sessionCookie = getSessionCookie(request)

  // Allow unauthenticated access to public routes
  if (!sessionCookie && PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next()
  }

  // Unauthenticated on protected route → login
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Full session lookup only when role-based routing is needed (post-login redirect)
  // For per-request role checks use Better Auth in layout Server Components instead
  if (pathname === '/login' && sessionCookie) {
    const session = await auth.api.getSession({ headers: request.headers })
    const role = (session?.user as any)?.role ?? 'customer'
    const dest = ROLE_REDIRECTS[role] ?? '/'
    return NextResponse.redirect(new URL(dest, request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
}
```

> **Critical:** In Next.js 16 the file is `proxy.ts` and the export is `export function proxy(...)`. Using `middleware.ts` or `export function middleware(...)` is deprecated and will cause a build warning.

> **Runtime note:** `proxy.ts` runs on Node.js runtime only in Next.js 16. Edge runtime is not supported. Do not add `export const runtime = 'edge'`.

### Pattern 2: Eden Treaty Client with Cross-Repo Path Alias

**What:** Type-safe API client inferring types directly from the backend `App` export.
**When to use:** Every REST call and WebSocket connection to the backend.

```typescript
// Source: https://elysiajs.com/eden/treaty/overview
// src/lib/api.ts
import { treaty } from '@elysiajs/eden'
import type { App } from '@backend/index'   // path alias to ../app-api-flashshell/src/index.ts

// The URL is the backend; the generic is the type — no runtime dep on backend code
export const api = treaty<App>(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000')
```

```json
// tsconfig.json — add to "paths"
{
  "@/*": ["./src/*"],
  "@backend/*": ["../app-api-flashshell/src/*"]
}
```

> **Version lock:** The `elysia` devDep in this repo MUST be `1.4.27` — the exact version installed in the backend. Mismatched versions silently break type inference with no error. Run `bun add -D elysia@1.4.27`.

> **Type-only import:** The `import type` (or just `import`) of `App` from the backend brings ONLY types into the frontend bundle — no backend runtime code is bundled. TypeScript's `isolatedModules: true` enforces this.

### Pattern 3: Better Auth Frontend Client

**What:** Mirrors the backend Better Auth config on the frontend for login, logout, and session access.
**When to use:** Login form action, session reads in Server Components.

```typescript
// Source: https://better-auth.com/docs/integrations/next
// src/lib/auth.ts
import { createAuthClient } from 'better-auth/client'

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000',
})
```

```typescript
// src/lib/auth-server.ts (server-only — used in proxy.ts and Server Components)
import 'server-only'
import { betterAuth } from 'better-auth'
// NOTE: This is a minimal re-declaration pointing to the backend for session API use.
// Alternatively import auth directly from the backend repo via path alias.
export { auth } from '@backend/plugins/auth/better-auth'
```

> **Simpler alternative:** Since the backend is a local repo accessible via path alias, proxy.ts can import `auth` directly from `@backend/plugins/auth/better-auth` rather than re-declaring it. This avoids config drift.

### Pattern 4: WebSocket Hook (StrictMode-Safe)

**What:** Base `useWebSocket` hook that maintains exactly one connection even under React StrictMode's double-invoke.
**When to use:** Any component that needs a real-time WebSocket channel.

```typescript
// Source: https://react.dev/reference/react/useEffect (cleanup pattern)
// src/hooks/useWebSocket.ts
'use client'
import { useEffect, useRef, useCallback } from 'react'

type WSStatus = 'connecting' | 'open' | 'closed' | 'error'

export function useWebSocket(url: string | null) {
  const wsRef = useRef<WebSocket | null>(null)
  const statusRef = useRef<WSStatus>('closed')

  const connect = useCallback(() => {
    if (!url || wsRef.current?.readyState === WebSocket.OPEN) return
    const ws = new WebSocket(url)
    wsRef.current = ws
    statusRef.current = 'connecting'

    ws.onopen = () => { statusRef.current = 'open' }
    ws.onerror = () => { statusRef.current = 'error' }
    ws.onclose = () => { statusRef.current = 'closed'; wsRef.current = null }

    return ws
  }, [url])

  useEffect(() => {
    const ws = connect()
    // Cleanup: React StrictMode will call this immediately in dev,
    // then re-run the effect — resulting in exactly one live connection
    return () => {
      ws?.close()
      wsRef.current = null
    }
  }, [connect])

  return { wsRef, statusRef }
}
```

> **StrictMode behavior:** React 19 (StrictMode) double-invokes effects in development. The cleanup `return () => { ws?.close() }` ensures the first WS is closed before the second is opened. In production there is no double-invoke. One connection in DevTools is the expected result.

> **Channel naming:** Backend channels are `order:{orderId}`, `kds`, `logistics`, `control`. The WebSocket endpoint is `ws://localhost:3000/ws/:channel` with a Bearer token in the initial HTTP upgrade headers.

### Pattern 5: Zustand Store with SSR-Safe Provider

**What:** Store factory pattern — avoids sharing state across SSR requests.
**When to use:** Cart store (per-session), session store (user identity).

```typescript
// Source: https://docs.pmnd.rs/zustand/getting-started/introduction
// src/stores/session.ts
import { create } from 'zustand'

interface SessionState {
  user: { id: string; role: string; name: string } | null
  setUser: (user: SessionState['user']) => void
  clearUser: () => void
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}))
```

```typescript
// src/stores/cart.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CartItem { id: string; name: string; price: number; qty: number }
interface CartState {
  items: CartItem[]
  add: (item: Omit<CartItem, 'qty'>) => void
  remove: (id: string) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) => set((s) => {
        const existing = s.items.find(i => i.id === item.id)
        if (existing) return { items: s.items.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i) }
        return { items: [...s.items, { ...item, qty: 1 }] }
      }),
      remove: (id) => set((s) => ({ items: s.items.filter(i => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'flashshell-cart' }  // localStorage key
  )
)
```

### Pattern 6: Route Group Layout Structure

**What:** Each actor panel has an isolated layout that wraps actor-specific Providers.
**When to use:** One layout per Route Group.

```typescript
// app/(kitchen)/layout.tsx
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/layout
export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark min-h-screen bg-zinc-950 text-zinc-50">
      {/* forced dark — Tailwind 4 class-based dark mode */}
      {children}
    </div>
  )
}
```

### Anti-Patterns to Avoid

- **Using `middleware.ts` in Next.js 16:** The file must be `proxy.ts` with export `proxy`. The old name still loads but emits a deprecation warning. New code must use `proxy.ts`.
- **Edge runtime in proxy.ts:** Not supported in Next.js 16. Do not set `export const config = { runtime: 'edge' }`.
- **Calling `auth.api.getSession()` on every proxy invocation:** This makes a DB call on every request. Use `getSessionCookie()` for the fast path; only call `getSession()` for the post-login role redirect.
- **Installing `elysia` as a regular dependency:** It should be `devDependencies` only — it is used for type inference, never at runtime on the frontend.
- **Version mismatch between frontend `elysia` devDep and backend `elysia`:** Eden Treaty silently loses type inference. Pin to `1.4.27`.
- **`@/*` alias still pointing to `./`:** After creating `src/`, update tsconfig `paths` to `"@/*": ["./src/*"]` or all `@/lib/...` imports will break.
- **Global Zustand store defined at module level in Server Components:** Stores are singletons per Node.js process, causing state bleed between SSR requests. Use the store only in Client Components (`'use client'`).
- **WebSocket connection in a Server Component:** WebSockets are browser APIs. Only `'use client'` components can use the hook.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Session cookie parsing | Manual cookie string parsing | `getSessionCookie()` from `better-auth/cookies` | Handles cookie prefix, signing validation, config alignment |
| JWT encode/decode | Custom base64 parsing | `jose` `jwtVerify` / `SignJWT` | Handles expiry, algorithm, clock skew, tamper detection |
| HTTP client with type safety | Generic fetch wrapper | Eden Treaty `treaty<App>()` | Eliminates entire class of runtime API contract errors |
| Cart persistence | Custom localStorage sync | Zustand `persist` middleware | Handles hydration, storage events, serialization |
| Component primitives | Custom Dialog/Sheet/Button | Shadcn/UI (Radix headless) | Accessibility (ARIA), keyboard nav, portal, focus trap — each is 200–500 lines of correct code |

**Key insight:** Every item in this table looks simple until you hit the edge cases (expiry, rehydration, focus trap, algorithm mismatches). The standard libraries exist because each of these problems has sharp corners.

---

## Common Pitfalls

### Pitfall 1: Elysia Version Mismatch Silently Breaks Eden Treaty
**What goes wrong:** `api.someRoute.get()` returns `any` instead of the typed response. TypeScript stops catching errors.
**Why it happens:** Eden Treaty's type inference is built on Elysia's internal generic types. If the frontend's `elysia` devDep version differs from the backend's, the generics don't align.
**How to avoid:** After checking the backend's installed version (`cat ../app-api-flashshell/node_modules/elysia/package.json | grep version` → `1.4.27`), install exactly `bun add -D elysia@1.4.27`.
**Warning signs:** `app.someRoute.get()` autocomplete shows `any` in VS Code hover; no compile error on invalid field access.

### Pitfall 2: proxy.ts File and Export Name
**What goes wrong:** Auth routing silently does nothing; requests pass through without redirect.
**Why it happens:** Next.js 16 deprecated `middleware.ts`. If the file is named `middleware.ts` or the export is `middleware`, behavior may be undefined in newer minor versions.
**How to avoid:** File must be `proxy.ts` at the project root (same level as `app/`). Export must be `export function proxy(request: NextRequest)` or a default export named `proxy`.
**Warning signs:** Running `next build` emits a deprecation warning referencing `middleware`.

### Pitfall 3: Better Auth Session Has Role — But NOT as Raw JWT
**What goes wrong:** Trying to decode `better-auth.session_token` with `jwtVerify` to get role. The token is encrypted/signed by Better Auth and the payload shape is internal.
**Why it happens:** Better Auth does not issue plain readable JWTs by default. The session token is an opaque encrypted value; role is stored in the DB-backed session, not the cookie value.
**How to avoid:** Use `auth.api.getSession({ headers: request.headers })` which does the DB lookup and returns the full user object including `role`. Only do this on the post-login redirect route to avoid per-request DB calls.
**Warning signs:** `jwtVerify` throws `JWTInvalid` or returns a payload with no `role` field.

### Pitfall 4: React StrictMode Double WebSocket
**What goes wrong:** Two WebSocket connections appear in DevTools; server sees duplicate connections.
**Why it happens:** React 19 StrictMode double-invokes `useEffect` in dev. If cleanup doesn't close the WS, the first one stays open when the second connects.
**How to avoid:** Always return a cleanup function from `useEffect` that calls `ws.close()`. The cleanup runs synchronously before the re-run.
**Warning signs:** Two entries with the same URL appear in the DevTools Network WS tab on mount.

### Pitfall 5: `@/*` Path Alias After `src/` Creation
**What goes wrong:** All `@/lib/...`, `@/hooks/...`, `@/components/...` imports resolve to the project root instead of `src/`, causing "module not found" errors.
**Why it happens:** The existing `tsconfig.json` has `"@/*": ["./*"]`. After `mkdir src`, the alias must be updated to `"@/*": ["./src/*"]`.
**How to avoid:** Update tsconfig immediately after creating `src/`. Run `bun run build` or `tsc --noEmit` to catch any mis-resolving imports.
**Warning signs:** TypeScript "Cannot find module '@/lib/api'" after creating `src/lib/api.ts`.

### Pitfall 6: Shadcn/UI Init Fails on Tailwind 4 Without Canary CLI
**What goes wrong:** `bunx shadcn init` (stable) generates Tailwind 3 config and incompatible CSS variables. Components render with broken styles.
**Why it happens:** The stable shadcn CLI predates Tailwind 4 support. Tailwind 4 uses `@theme inline` instead of `tailwind.config.js`, and shadcn's stable CLI generates the old format.
**How to avoid:** Always use `bunx shadcn@canary init` for Tailwind 4 projects. This generates CSS variables using `@theme inline` format compatible with Tailwind 4's CSS-first configuration.
**Warning signs:** `shadcn init` creates a `tailwind.config.js` or `tailwind.config.ts` file (Tailwind 4 does not need this file).

---

## Code Examples

Verified patterns from official sources:

### Eden Treaty: Smoke Test for FOUND-02
```typescript
// src/lib/api.ts — compile error test
// Source: https://elysiajs.com/eden/treaty/overview
import { treaty } from '@elysiajs/eden'
import type { App } from '@backend/index'

export const api = treaty<App>(process.env.NEXT_PUBLIC_API_URL!)

// This MUST produce a TypeScript error:
// api.nonExistentRoute.get()
// ^^^^^^^^^^^^^^^^^ TS2339: Property 'nonExistentRoute' does not exist
```

### Better Auth: Frontend Auth Client
```typescript
// src/lib/auth.ts
// Source: https://better-auth.com/docs/integrations/next
import { createAuthClient } from 'better-auth/client'

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL!,
})
// Usage in login page: authClient.signIn.email({ email, password })
// Usage for logout: authClient.signOut()
```

### proxy.ts: Role-Based Redirect After Login
```typescript
// proxy.ts (project root)
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
// Source: https://better-auth.com/docs/integrations/next
import { NextRequest, NextResponse } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

const ROLE_DEST: Record<string, string> = {
  customer: '/', chef: '/kitchen', delivery: '/delivery', admin: '/admin'
}

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request)
  const { pathname } = request.nextUrl

  // Public: no session needed
  if (pathname === '/' || (pathname === '/login' && !sessionCookie)) {
    return NextResponse.next()
  }

  // Already authenticated → redirect away from /login
  if (pathname === '/login' && sessionCookie) {
    // Import auth from backend path alias — avoids config re-declaration
    const { auth } = await import('@backend/plugins/auth/better-auth')
    const session = await auth.api.getSession({ headers: request.headers })
    const role = (session?.user as any)?.role ?? 'customer'
    return NextResponse.redirect(new URL(ROLE_DEST[role] ?? '/', request.url))
  }

  // Protected routes: require session
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
}
```

### Shadcn/UI: Tailwind 4 CSS Variables (globals.css)
```css
/* app/globals.css — after shadcn@canary init with zinc + class dark mode */
/* Source: https://ui.shadcn.com/docs/tailwind-v4 */
@import "tailwindcss";

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  /* ...shadcn generates the full set */
}

:root {
  --background: hsl(0 0% 100%);
  --foreground: hsl(240 10% 3.9%);
  --primary: hsl(240 5.9% 10%);
  --primary-foreground: hsl(0 0% 98%);
}

.dark {
  --background: hsl(240 10% 3.9%);
  --foreground: hsl(0 0% 98%);
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `middleware.ts` + `export function middleware` | `proxy.ts` + `export function proxy` | Next.js 16.0.0 (2025) | File and export must be renamed; old name deprecated |
| Edge runtime for auth middleware | Node.js runtime (only option in proxy.ts) | Next.js 16.0.0 | Cannot use edge-only APIs; Node.js libraries work |
| `tailwind.config.js` with shadcn v3 config | CSS-first `@theme inline` in globals.css | Tailwind 4 / shadcn canary | No config file needed; run `shadcn@canary init` |
| `params` accessed synchronously in layouts | `const { slug } = await props.params` | Next.js 16 (breaking) | All `params` and `searchParams` are now async Promises |
| `unstable_cacheLife` / `unstable_cacheTag` | `cacheLife` / `cacheTag` (stable) | Next.js 16 | Remove `unstable_` prefix |

**Deprecated/outdated:**
- `middleware.ts`: Deprecated in Next.js 16 — use `proxy.ts`
- `skipMiddlewareUrlNormalize` next.config option: Renamed to `skipProxyUrlNormalize`
- Edge runtime in proxy: Not supported in Next.js 16; Node.js runtime only
- `serverRuntimeConfig` / `publicRuntimeConfig`: Removed in Next.js 16 — use env vars directly

---

## Open Questions

1. **Does `import { auth } from '@backend/plugins/auth/better-auth'` work in proxy.ts?**
   - What we know: proxy.ts runs in Node.js runtime; path alias imports from `../app-api-flashshell/src/` are TypeScript-resolved at build time
   - What's unclear: Whether the backend's `better-auth` dependency and its DB client (`drizzle + neon`) will load correctly in the Next.js server context, or if it will try to connect to Postgres at module load time
   - Recommendation: Test at start of Wave 1 with a simple `console.log(await auth.api.getSession(...))`. If the DB client causes issues at import time, fall back to re-declaring `betterAuth` with the same secret and pointing to the backend URL via `auth.api` calls using `NEXT_PUBLIC_API_URL` as a proxy.

2. **Better Auth `role` field in session — is it populated at login?**
   - What we know: The backend defines `role` as an `additionalField` on `user` with `input: false` and default `customer`; the seed script sets other roles
   - What's unclear: Whether `auth.api.getSession()` returns the user's `role` field in the session object automatically or requires a separate DB call
   - Recommendation: Test with a seeded `chef` user after login. Check `session.user.role` in proxy.ts. If undefined, the auth plugin may need `user.additionalFields` configured on the frontend `betterAuth` instance as well.

3. **Eden Treaty WebSocket subscription pattern with Better Auth headers**
   - What we know: The backend WS endpoint (`/ws/:channel`) requires a Bearer token in the initial HTTP upgrade `beforeHandle`
   - What's unclear: Whether Eden Treaty's WS API supports setting custom headers for the upgrade, or whether the token must be passed as a query parameter
   - Recommendation: Check Eden Treaty WS docs at `https://elysiajs.com/eden/treaty/websocket`. If headers are unsupported, use `new WebSocket(url + '?token=' + token)` as fallback in `useWebSocket.ts`.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None detected — Wave 0 must install |
| Config file | None — see Wave 0 |
| Quick run command | `bun test` (Bun's built-in test runner) |
| Full suite command | `bun test` |

Bun ships a built-in test runner compatible with Jest API (`describe`, `it`, `expect`). No additional framework install needed for unit/integration tests. For E2E, Playwright is the standard choice but is out of scope for Phase 1 (no user-facing features).

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FOUND-01 | `api` object created without throw | smoke | `bun test src/lib/api.test.ts` | ❌ Wave 0 |
| FOUND-02 | Accessing nonexistent field is a TS error | type-check | `bun run build` or `bunx tsc --noEmit` | ❌ Wave 0 |
| FOUND-03 | `/login` redirects authenticated user to `/kitchen` (chef role) | integration | `bun test src/proxy.test.ts` | ❌ Wave 0 |
| FOUND-04 | Route group layouts render without error | smoke (build) | `bun run build` | ❌ Wave 0 |
| FOUND-05 | Button/Dialog/Sheet render in browser | smoke (dev server visual) | `bun run dev` + manual | N/A |
| FOUND-06 | `useWebSocket` shows 1 connection in StrictMode | unit | `bun test src/hooks/useWebSocket.test.ts` | ❌ Wave 0 |
| FOUND-07 | `NEXT_PUBLIC_API_URL` is defined and readable | smoke | `bun test src/lib/env.test.ts` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `bunx tsc --noEmit && bun test`
- **Per wave merge:** `bun test && bun run build`
- **Phase gate:** Full suite green + Shadcn/UI Button renders visually before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/lib/api.test.ts` — covers FOUND-01 (Eden Treaty client init)
- [ ] `src/proxy.test.ts` — covers FOUND-03 (role redirect logic)
- [ ] `src/hooks/useWebSocket.test.ts` — covers FOUND-06 (single connection)
- [ ] `src/lib/env.test.ts` — covers FOUND-07 (env var availability)
- [ ] Type-check gate: `bunx tsc --noEmit` — covers FOUND-02

Bun test runner requires no config file. `bun test` discovers `*.test.ts` files automatically.

---

## Sources

### Primary (HIGH confidence)

- https://nextjs.org/docs/app/guides/upgrading/version-16 — Confirmed proxy.ts rename, Node.js-only runtime, async params, all breaking changes
- https://nextjs.org/docs/app/api-reference/file-conventions/proxy — Exact proxy function signature, cookie/header API, matcher config
- https://nextjs.org/docs/app/guides/authentication — jose pattern, Better Auth recommendation, session cookie flow in proxy
- https://better-auth.com/docs/integrations/next — `getSessionCookie()` API, session in proxy.ts pattern
- https://elysiajs.com/eden/treaty/overview — Eden Treaty basic client setup, type-safe import pattern
- https://elysiajs.com/eden/installation — `bun add @elysiajs/eden` + `bun add -d elysia` version matching requirement
- https://ui.shadcn.com/docs/tailwind-v4 — Tailwind 4 init with `shadcn@canary`, `@theme inline` CSS var format
- `/home/maverick/proyectos/dark-kitchen/app-api-flashshell/` — Live backend: Elysia 1.4.27, Better Auth 1.5.5, role field in additionalFields, WS channel topology

### Secondary (MEDIUM confidence)

- https://github.com/pmndrs/zustand — Zustand 5 `persist` middleware pattern for cart
- WebSearch results for Zustand + Next.js 15/16 + React 19 — confirmed provider pattern for SSR safety

### Tertiary (LOW confidence)

- WebSearch for WebSocket StrictMode behavior — single source; pattern is consistent with React docs on cleanup but not officially documented as "one connection in DevTools" test

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified Elysia version from live backend; all library versions from official sources
- Architecture: HIGH — proxy.ts pattern from official Next.js 16 docs; Better Auth pattern from official docs
- Pitfalls: HIGH for version mismatch + proxy rename (verified); MEDIUM for Better Auth role DB call behavior (requires runtime test)
- Cross-repo type strategy: HIGH — path alias approach confirmed feasible; actual import behavior in proxy.ts is MEDIUM (open question 1)

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable frameworks; Better Auth and Elysia move quickly — recheck if backend updates elysia version)
