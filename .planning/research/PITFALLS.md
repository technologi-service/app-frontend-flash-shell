# Pitfalls Research

**Domain:** Multi-actor Next.js 15 App Router frontend consuming Elysia/Eden Treaty backend with real-time WebSockets (Dark Kitchen / KDS)
**Researched:** 2026-03-15
**Confidence:** HIGH (critical pitfalls), MEDIUM (architectural tradeoffs)

---

## Critical Pitfalls

### Pitfall 1: Eden Treaty Loses All Type Inference When App Type Is Imported Across Package Boundaries

**What goes wrong:**
When the `App` type is imported from an external backend repository (not co-located), Eden Treaty silently falls back to `any` for all inferred response types. The client compiles without errors but TypeScript never catches contract violations — the entire type-safety guarantee is lost, not just degraded.

**Why it happens:**
Eden Treaty's type inference depends on TypeScript being able to resolve the Elysia `App` type through the same module graph. When crossing package boundaries — especially when the backend uses `.use()` plugins or `.mount()` — the compiler cannot traverse the full type chain and collapses to `any`. Path aliases (e.g., `@/`) that are not identically configured in both repos make this worse.

**How to avoid:**
- Export only the `App` type (not the full Elysia instance) from the backend repo as a dedicated type-only package or as a published npm package with `"types"` entry point.
- Validate type inference immediately after setup: write a test endpoint in Elysia and assert in the frontend that accessing a non-existent field causes a TypeScript error. If it doesn't, types are `any`.
- Pin exact matching Elysia versions in both repos — Eden depends on the same `Elysia` class version for inference to work.
- Avoid path aliases in the backend's exported types. Use bare relative imports or package-name imports only.
- If the backend uses complex plugins with `.macro()` or `.mount()`, export types from the root app level, not from plugin modules.

**Warning signs:**
- `api.someEndpoint.get()` returns `Promise<any>` in IDE instead of a typed response.
- Hovering over `.data` in the client shows `any`.
- TypeScript does not error when you access `response.data.nonExistentField`.

**Phase to address:** Phase 1 (Infrastructure Base — Eden Treaty setup). Validate type inference with a smoke test before writing any feature code.

---

### Pitfall 2: WebSocket Connections Created in useEffect Without Strict Cleanup Cause Memory Leaks and Duplicate Connections

**What goes wrong:**
WebSocket connections opened in `useEffect` are not properly closed on component unmount. In React 18/19 StrictMode (enabled by default in Next.js), `useEffect` runs twice on mount in development, creating two WebSocket connections to the Elysia server. In production, if the KDS or Consumer tracking component unmounts and remounts (e.g., route navigation), connections accumulate without being closed.

**Why it happens:**
Developers follow basic `useEffect` patterns but omit the cleanup return or call `.close()` on a stale reference. Eden Treaty's `ws.subscribe()` returns an `EdenWS` instance that extends native `WebSocket` — developers miss that `.close()` must be called explicitly, and that the subscription callback closure may still fire after unmount.

**How to avoid:**
```typescript
useEffect(() => {
  const ws = api.orders.subscribe();

  ws.on('message', (data) => {
    // guard: only update state if still mounted
    setOrders(data);
  });

  return () => {
    ws.close(); // Always close on cleanup
  };
}, []); // Empty dep array = one connection per mount
```
- Wrap in a custom hook (`useOrderStream`, `useKDSStream`) that encapsulates lifecycle.
- Test in StrictMode: if you see two connection logs in development, cleanup is broken.
- For the KDS and consumer tracking panels, consider a singleton WebSocket context (React Context or Zustand) so reconnection logic lives in one place, not in each component.

**Warning signs:**
- Browser DevTools shows multiple WebSocket connections to the same endpoint.
- Memory usage grows as users navigate between panels.
- Event handlers fire after component has unmounted (React "Can't perform a state update on an unmounted component" warning).

**Phase to address:** Phase 2 (Consumer Panel, real-time order tracking) and Phase 3 (Kitchen KDS). Establish the WebSocket hook pattern in Phase 1 scaffolding so all panels inherit it.

---

### Pitfall 3: Placing "use client" Too High in the Component Tree Destroys Server Component Benefits

**What goes wrong:**
The Kitchen panel, Admin dashboard, and Consumer menu are initially built as fully client-rendered pages because developers add `"use client"` at the layout or page level to support one interactive piece (e.g., a status button, a cart counter). This ships entire page trees as client JavaScript bundles, eliminating Server Component benefits — slower initial load, no SSR for the menu catalog, and larger bundles.

**Why it happens:**
When a component needs interactivity (WebSocket subscription, `useState`, event handler), the path of least resistance is to add `"use client"` at the file's top. Once a parent is a Client Component, all its children become client components too — the boundary is inherited downward.

**How to avoid:**
- Use the "leaf rule": push `"use client"` as far down the tree as possible, to the smallest interactive leaf component.
- The Consumer menu page (`/consumer/menu/page.tsx`) must remain a Server Component that fetches from Elysia as a plain `fetch` or `await api.menu.get()` (server-side). Only the "Add to cart" button leaf is a Client Component.
- Pattern: `<MenuPage>` (Server) renders `<MenuGrid>` (Server) which renders `<MenuItemCard>` (Server) which includes `<AddToCartButton>` (`"use client"`).
- For the KDS panel, the WebSocket subscription lives in a `<OrderStream>` Client Component wrapper; the surrounding layout (sidebar, headers) remain Server Components.

**Warning signs:**
- `next build` output shows large client bundle sizes for pages that should be mostly static.
- The word `"use client"` appears in `layout.tsx` files.
- Server-side data fetching (async `fetch`) is missing from page components — they use `useEffect` for initial data load instead.

**Phase to address:** Phase 1 (architecture scaffolding for route groups). Establish the Server/Client boundary pattern with a documented example before each actor panel is built.

---

### Pitfall 4: WebSockets Cannot Be Hosted on Vercel Serverless — The Frontend Connects to the Wrong Endpoint

**What goes wrong:**
Developers assume the Next.js frontend deployed on Vercel can proxy or co-host WebSocket connections alongside the app. They configure the WebSocket URL as a relative path or the same domain as the frontend. In production, Vercel serverless functions terminate after request completion and cannot hold persistent connections — WebSocket connections fail silently or immediately disconnect.

**Why it happens:**
`next dev` works fine because the development server is a long-running Node.js process. The failure only surfaces in production or staging deployments on Vercel.

**How to avoid:**
- The Elysia backend is already a separate repository and deployment target — use its absolute URL for all WebSocket connections, never a relative path.
- Configure `NEXT_PUBLIC_WS_URL` and `NEXT_PUBLIC_API_URL` as environment variables pointing to the Elysia deployment host (e.g., Railway, Fly.io, or a VPS).
- Never route WebSocket traffic through Next.js API routes (`app/api/`) — the frontend is purely a WebSocket *client*, connecting directly to Elysia's WebSocket endpoints.
- Validate in `next.config.ts`: add `rewrites` only for REST API calls if needed, never for WebSocket upgrade requests.

**Warning signs:**
- WebSocket connections work in `next dev` but fail in Vercel preview deployments.
- Environment variable `NEXT_PUBLIC_WS_URL` is not set or defaults to `localhost`.
- WebSocket URL contains `/api/` path segments served by Next.js.

**Phase to address:** Phase 1 (infrastructure, environment configuration). Set up `.env.local`, `.env.production`, and `.env.example` with correct URL separation before any WebSocket feature is built.

---

### Pitfall 5: Shadcn/UI CLI Fails on Tailwind 4 Projects Without CSS-First Configuration Awareness

**What goes wrong:**
Running `npx shadcn@latest init` on a project with Tailwind CSS 4 fails or produces broken output because the CLI previously validated Tailwind by looking for `tailwind.config.js` — a file that no longer exists in Tailwind 4's CSS-first configuration model. Additionally, components using `tailwindcss-animate` break because that plugin is deprecated in favor of `tw-animate-css`.

**Why it happens:**
Tailwind 4 replaced `tailwind.config.js` with `@theme` directives in CSS. Older Shadcn CLI versions did not understand this, and documentation for the combination was sparse until mid-2025.

**How to avoid:**
- Use `shadcn@canary` or `shadcn@latest` (post-mid-2025) which supports Tailwind 4 natively.
- Follow the Tailwind v4 installation path at `ui.shadcn.com/docs/tailwind-v4`, not the generic installation docs.
- After `shadcn init`, verify `globals.css` uses `@import "tw-animate-css"` (not `@plugin 'tailwindcss-animate'`).
- CSS variable mapping: Shadcn uses `--color-*` prefix for Tailwind 4 compatibility. Do not rename these variables without updating the `@theme` block in `globals.css`.
- Remove `autoprefixer` and `postcss-import` from PostCSS config — Tailwind 4's `@tailwindcss/postcss` handles both.

**Warning signs:**
- `npx shadcn init` throws "Could not find Tailwind CSS config" error.
- Installed components render without any styling (classes resolve to undefined).
- Console errors about `tailwindcss-animate` not found.
- `tailwind.config.js` or `tailwind.config.ts` is missing but the error expects it.

**Phase to address:** Phase 1 (Infrastructure Base — Shadcn/UI installation). Validate with a test component render before proceeding to any actor panel.

---

### Pitfall 6: Zustand Persist Middleware Causes Hydration Mismatch with Next.js App Router

**What goes wrong:**
The cart store (`useCartStore`) or session store uses Zustand's `persist` middleware to survive page refreshes. On initial render, the server generates HTML with empty/default state, but the client immediately hydrates from `localStorage` with the persisted state. React detects the mismatch and logs a hydration error; in some cases, the mismatch causes a full client-side re-render that flickers or wipes user input.

**Why it happens:**
Server Components and the initial client render use the store's default state. `persist` only runs after mount, reading from `localStorage` which is not available server-side. The mismatch is between the server's default and the client's persisted state.

**How to avoid:**
- Use the `skipHydration` option in Zustand persist and manually call `useCartStore.persist.rehydrate()` inside a `useEffect` on mount.
- Alternatively, wrap any component that reads persisted state with a `<ClientOnly>` guard that renders `null` on the server and the real component after hydration.
- Pattern for the cart icon (shows count): initialize count as `0` on both server and client; update from store only after mount via `useEffect` to avoid mismatch.
- Never read persisted Zustand state directly in Server Components — they always see default values.

**Warning signs:**
- React "Hydration failed" or "Text content does not match server-rendered HTML" errors in browser console.
- Cart item count flickers from 0 to the correct value on page load.
- `useHydration` pattern (mounting flag) is absent from components that display persisted store values.

**Phase to address:** Phase 2 (Consumer Panel — cart implementation). Add the hydration-safe pattern to the cart store definition before building any cart UI.

---

### Pitfall 7: JWT Role-Based Routing Relies Solely on Middleware — Authentication Bypass Is Possible

**What goes wrong:**
The routing logic places all role-checking in `middleware.ts`. When a user with a `chef` role navigates directly to `/consumer/checkout`, middleware is the only guard. This is architecturally fragile: middleware can be bypassed (CVE-2025-29927 showed the `x-middleware-subrequest` header allowed complete middleware bypass in Next.js < 15.2.3), and any upgrade path that misses the patch exposes all actor panels.

**Why it happens:**
Middleware feels like the natural "gate" — it runs before routes, so developers stop there. The backend's JWT validation is not called at the data-fetch layer because the frontend treats the role as already verified.

**How to avoid:**
- Use middleware as UX routing only (redirect to correct panel), never as the security boundary.
- Every Server Component that fetches sensitive data must independently verify the JWT by calling the Elysia backend's auth endpoint or decoding the token server-side.
- Keep Next.js at `>= 15.2.3` to patch CVE-2025-29927. Add a `.nvmrc`/`package.json` engine constraint to enforce minimum version.
- Strip `x-middleware-subrequest` at the reverse proxy or Vercel edge config as an additional defense.
- The backend Elysia server must enforce role-based access on its own endpoints — if a consumer JWT calls a kitchen endpoint, Elysia must reject it regardless of what the frontend middleware does.

**Warning signs:**
- Data fetching in Server Components does not include the `Authorization` header.
- Route access control only exists in `middleware.ts`.
- The backend does not return 403 on role mismatch — it trusts the frontend to enforce roles.

**Phase to address:** Phase 1 (auth routing scaffolding). Document the two-layer approach (middleware for UX + backend for enforcement) before any protected route is built.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Add `"use client"` to page-level components to avoid RSC complexity | Faster initial development, familiar React patterns | Entire page tree ships as client JS; eliminates SSR benefits for SEO-sensitive consumer menu | Never for the consumer menu page; acceptable for internal-only KDS/Admin panels |
| Use direct `fetch` calls instead of Eden Treaty for "simple" endpoints | Avoids Eden Treaty setup complexity | Bypasses TypeScript contract; backend changes cause silent runtime failures instead of build errors | Never — the entire value proposition of the stack is type-safety end-to-end |
| Open WebSocket connections at the module level (outside React) | Avoids lifecycle management complexity | Connections persist across route navigations; cannot reconnect after errors; multiple tabs share state unexpectedly | Never |
| Store JWT in `localStorage` instead of `httpOnly` cookie | Easier to read in client components | Exposes token to XSS; any injected script can exfiltrate the token | Never |
| Skip WebSocket reconnection logic ("it usually stays connected") | Saves ~30 lines of code | KDS chefs lose order updates silently; no toast or visual indication of disconnection | Never for KDS; acceptable in MVP for lower-stakes panels |
| Hard-code actor panel URLs (`/kitchen`, `/consumer`) in components | Avoids importing route constants | Route group restructuring breaks multiple components; route groups may change during development | Never after Phase 1 route structure is finalized |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Eden Treaty — type import from external backend repo | Import the running `app` object instead of just the `App` type | Export `type App = typeof app` from backend; import only the type in frontend: `import type { App } from '@backend/types'` |
| Eden Treaty — WebSocket in client component | Call `api.orders.subscribe()` directly in render body | Call inside `useEffect` with cleanup return that calls `.close()` |
| Eden Treaty — Elysia version mismatch | Backend upgrades Elysia; frontend `node_modules` has older version | Pin both repos to the same Elysia version; add version check to CI |
| Shadcn/UI — component adding after Tailwind 4 init | Run `npx shadcn add` without checking version compatibility | Always use `shadcn@latest`; verify `tw-animate-css` (not `tailwindcss-animate`) is present after each add |
| Zustand — reading store in Server Component | `const cart = useCartStore.getState()` in a Server Component | Server Components cannot call hooks or access client stores; pass data as props or fetch from the API |
| Next.js middleware — role routing | Decode JWT in middleware using `jsonwebtoken` (Node.js) | Use `jose` (Edge-compatible) for JWT decoding in middleware; `jsonwebtoken` uses Node.js APIs not available in Edge runtime |
| GPS polling (Delivery panel) — `setInterval` in useEffect | No cleanup on unmount; interval fires after page navigation | Always return `() => clearInterval(id)` from `useEffect`; pause interval when browser tab is hidden using `visibilitychange` event |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| All actor panels in a single Next.js bundle | Slow initial load for all users; chef loading consumer CSS/JS | Route groups with separate `layout.tsx` naturally split bundles; verify with `next build` bundle analyzer | Day 1 if not structured with route groups |
| Recharts / TanStack Table imported in Server Components | Build error or entire chart library in server bundle | Mark Admin panel pages with `"use client"` or wrap chart/table in a client leaf component | First time Admin panel is rendered on server |
| GPS coordinates sent every 10s with Eden Treaty regardless of connection state | Failed requests queue up; stale coordinates sent after WebSocket reconnect | Check WebSocket `readyState` before sending; use `navigator.onLine` guard; debounce sends if tab is hidden | Delivery driver enters tunnel or weak signal area |
| Re-subscribing to WebSocket on every render of the KDS page | Exponentially growing connections; duplicate order notifications | Stable `useEffect` dependency array; use `useRef` to track active subscription | When KDS component receives any prop or state change |
| Optimistic UI for order status without server confirmation | Chef marks order "ready" but backend rejects; UI shows wrong state | Use React 19's `useOptimistic` with a rollback on API error; always listen for server-side correction via WebSocket | On any network degradation or backend validation failure |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Using middleware as sole authentication gate (CVE-2025-29927 pattern) | Attackers bypass all role-based routing by spoofing `x-middleware-subrequest` header | Validate JWT at data-fetch layer in every Server Component; keep Next.js >= 15.2.3; strip header at proxy |
| Storing JWT in `localStorage` | XSS can exfiltrate token; attacker gains full session | Store JWT in `httpOnly` `Secure` cookie; read via `cookies()` in Server Components |
| Exposing backend URL in `NEXT_PUBLIC_` variables beyond what's needed | Leaks internal topology; enables direct attack on backend | Only expose `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL`; never expose backend secrets or internal service URLs |
| Not validating actor-to-panel routing on the backend | Consumer JWT could call kitchen endpoints if frontend check is skipped | Every Elysia endpoint must enforce `role` claim from JWT; frontend role routing is UX-only |
| Rendering order details (customer address, phone) in Admin without access controls | Insider threat; support staff sees all PII | Scope API queries by role in Elysia; Admin panel should only display what the role is permitted to see |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No visual indicator when WebSocket disconnects | Chef does not notice they have stopped receiving orders; orders pile up invisibly | Show a persistent "Reconnecting..." banner on KDS when `ws.readyState !== WebSocket.OPEN`; auto-reconnect with exponential backoff |
| Order status updates arrive but UI does not re-render | Consumer sees stale "Preparing" state long after order is delivered | WebSocket message handler must call the store setter (Zustand action), not mutate state directly |
| Audio alerts for new orders require user gesture first | Browser blocks `AudioContext` on pages without prior user interaction; first order arrives silently | Pre-unlock `AudioContext` on any user click after page load; fallback to visual flash if audio is blocked |
| GPS tracking drains battery on Delivery panel | Delivery driver's phone dies before completing deliveries | Use `navigator.geolocation.watchPosition` with `maximumAge: 30000` and `timeout: 10000` instead of raw `setInterval`; stop watching when order is delivered |
| KDS shows all orders regardless of station | High-density kitchen with multiple chefs is overwhelmed; wrong chef handles wrong item | Design KDS data model to support station filtering from day 1; even if unused initially, the filter UI should be stubbed |

---

## "Looks Done But Isn't" Checklist

- [ ] **Eden Treaty type safety:** Verify TypeScript errors on invalid field access after backend type import — accessing a non-existent field must be a compile error, not silently typed as `any`.
- [ ] **WebSocket cleanup:** Navigate away from KDS/consumer tracking and back — browser DevTools Network tab should show exactly 1 active WebSocket connection, not accumulating ones.
- [ ] **Shadcn/UI components:** Render a `<Button>`, `<Dialog>`, and `<Sheet>` in a browser — if they render unstyled, the Tailwind 4 CSS variable mapping is broken.
- [ ] **Zustand hydration:** Reload the page with items in the cart — cart count must not flicker from 0 to N; no hydration errors in console.
- [ ] **Route group auth:** Directly navigate to `/kitchen/orders` with a consumer JWT — should be redirected, not shown the kitchen panel. Test the same with no JWT.
- [ ] **Vercel deployment WebSocket:** Deploy to a Vercel preview URL — WebSocket connections must point to the Elysia host URL, not to the Vercel domain. Verify in Network DevTools on the deployed URL.
- [ ] **Role enforcement at backend:** Call a kitchen Elysia endpoint directly (via curl or Postman) with a consumer-role JWT — must receive 403, not order data.
- [ ] **GPS interval cleanup:** Simulate backgrounding the Delivery panel tab — `visibilitychange` listener must pause GPS sends; no network requests should fire while tab is hidden.

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Eden Treaty types become `any` after backend updates | HIGH | Audit all API call sites for `any` types; coordinate with backend to re-export clean type-only package; re-validate with smoke test |
| WebSocket memory leaks discovered post-launch | MEDIUM | Refactor all WS subscriptions into a shared custom hook; deploy as hotfix; monitor connection count in browser DevTools |
| `"use client"` over-used across panels | MEDIUM | Page-by-page refactor to push boundary down; no production breakage but performance regression until fixed |
| Zustand hydration mismatch causing flicker in production | LOW | Add `skipHydration` + `useEffect` rehydration pattern; deploy as hotfix |
| CVE-2025-29927 found in deployed version | CRITICAL | Upgrade Next.js to >= 15.2.3 immediately; add proxy-level header strip as emergency mitigation; audit all middleware-protected routes |
| Shadcn/UI components unstyled after Tailwind 4 config change | LOW | Re-run `shadcn@latest init`; compare `globals.css` diff; restore `@theme` block and `tw-animate-css` import |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Eden Treaty type inference lost from external repo | Phase 1: Infrastructure Base | Smoke test: TypeScript must error on invalid field access from `api` client |
| WebSocket memory leaks and duplicate connections | Phase 1: Infrastructure Base (establish hook pattern) | DevTools: 1 WS connection per panel after mount/unmount cycle |
| `"use client"` over-use destroying RSC benefits | Phase 1: Architecture scaffolding | `next build` bundle analysis: consumer menu page must have near-zero client JS |
| WebSocket URL misconfigured for Vercel deployment | Phase 1: Environment configuration | Deployed preview: WS connects to Elysia host, not Vercel domain |
| Shadcn/UI + Tailwind 4 installation failure | Phase 1: Shadcn/UI setup | Component render test in browser after install |
| Zustand hydration mismatch | Phase 2: Consumer Panel (cart) | No hydration errors in console; cart count does not flicker |
| JWT middleware-only auth (CVE pattern) | Phase 1: Auth routing setup | Direct URL access with wrong role JWT returns redirect, not data |
| KDS WebSocket reconnection missing | Phase 3: Kitchen Panel | Disconnect network for 5s, reconnect — KDS auto-recovers without page reload |
| GPS interval memory leak | Phase 4: Delivery Panel | Unmount delivery component — no further network requests fired |
| Optimistic order status without rollback | Phase 3: Kitchen Panel, Phase 2: Consumer tracking | Simulate backend rejection — UI reverts to previous state, shows error toast |

---

## Sources

- [Eden Treaty WebSocket — ElysiaJS official docs](https://elysiajs.com/eden/treaty/websocket)
- [Eden Treaty loses type inference with cross-package imports — GitHub Issue #215](https://github.com/elysiajs/eden/issues/215)
- [Path alias breaks Eden Treaty typing — GitHub Issue #110](https://github.com/elysiajs/eden/issues/110)
- [Eden Treaty requires @types/bun — GitHub Issue #189](https://github.com/elysiajs/eden/issues/189)
- [Integration with Next.js — ElysiaJS official docs](https://elysiajs.com/integrations/nextjs)
- [Tailwind v4 + shadcn/ui — official shadcn docs](https://ui.shadcn.com/docs/tailwind-v4)
- [Shadcn Tailwind 4 validation failure — GitHub Issue #6446](https://github.com/shadcn-ui/ui/issues/6446)
- [Vercel WebSocket support limitations — Vercel Knowledge Base](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections)
- [Next.js App Router pitfalls — imidef.com (Feb 2026)](https://imidef.com/en/2026-02-11-app-router-pitfalls)
- [CVE-2025-29927 Next.js Middleware Authorization Bypass — ProjectDiscovery](https://projectdiscovery.io/blog/nextjs-middleware-authorization-bypass)
- [CVE-2025-29927 — Snyk analysis](https://snyk.io/blog/cve-2025-29927-authorization-bypass-in-next-js-middleware/)
- [Zustand hydration with Next.js App Router — GitHub Discussion #2788](https://github.com/pmndrs/zustand/discussions/2788)
- [Fixing hydration errors with Zustand persist — Medium](https://medium.com/@judemiracle/fixing-react-hydration-errors-when-using-zustand-persist-with-usesyncexternalstore-b6d7a40f2623)
- [React Server Components performance mistakes — LogRocket](https://blog.logrocket.com/react-server-components-performance-mistakes)
- [Next.js + WebSocket discussion — Vercel/next.js GitHub #58698](https://github.com/vercel/next.js/discussions/58698)
- [Server and Client Components — Next.js official docs](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Role-Based Access Control in Next.js 15 — Clerk](https://clerk.com/blog/nextjs-role-based-access-control)

---
*Pitfalls research for: multi-actor Next.js 15 App Router frontend, Elysia/Eden Treaty, dark kitchen (FlashShell)*
*Researched: 2026-03-15*
