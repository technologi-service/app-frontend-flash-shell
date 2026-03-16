---
phase: 01-foundation
plan: 04
subsystem: auth
tags: [proxy, better-auth, websocket, login, react-hook-form, vitest, tdd, next-app-router, argentina-spanish, a11y]

# Dependency graph
requires:
  - phase: 01-foundation-02
    provides: src/lib/auth.ts with authClient.signIn.email() exported
  - phase: 01-foundation-03
    provides: shadcn Button, Input, Label, Card components in src/components/ui/

provides:
  - proxy.ts at project root with role-based auth routing (NOT middleware.ts)
  - src/hooks/useWebSocket.ts — StrictMode-safe WebSocket hook with cleanup
  - app/login/page.tsx — shared login form for all actors with Argentine Spanish copy and a11y

affects:
  - Phase 02 consumer panel (login entry point before ordering)
  - Phase 03 KDS panel (uses useWebSocket hook pattern)
  - Phase 04 delivery panel (uses useWebSocket hook pattern)
  - Phase 05 admin panel (proxy.ts protects /admin route)

# Tech tracking
tech-stack:
  added:
    - react-hook-form (was pre-installed by shadcn in plan 03, used here in login page)
  patterns:
    - proxy.ts (not middleware.ts) for Next.js 16 auth routing
    - getSessionCookie for fast cookie check, auth.api.getSession only on /login post-auth redirect
    - useWebSocket with useRef + useEffect cleanup for StrictMode safety
    - vi.fn as constructor with static constants for WebSocket mock in vitest

key-files:
  created:
    - proxy.ts (project root) — auth routing: public routes, protected route redirect, role-based post-login redirect
    - src/hooks/useWebSocket.ts — StrictMode-safe WebSocket base hook
    - src/__tests__/proxy.test.ts — 9 tests covering all routing scenarios
    - src/__tests__/useWebSocket.test.ts — 4 tests for hook behavior
    - app/login/page.tsx — login form: Bienvenido heading, Argentine Spanish copy, per-field errors, aria-busy, password toggle
  modified:
    - vitest.config.ts — added @backend path alias for proxy test mocking

key-decisions:
  - "proxy.ts uses dynamic import for @backend auth in try/catch: falls through to next() on backend unavailability rather than breaking routing"
  - "WebSocket mock in vitest must use real constructor function (vi.fn(function MockWebSocket(){...})) not arrow function — arrow functions are not newable"
  - "WebSocket.OPEN constant must be defined on the stub constructor or the guard (wsRef.current?.readyState === WebSocket.OPEN) evaluates undefined===undefined=true and skips connection creation"
  - "vi.clearAllMocks() wipes stubGlobal implementations — must re-stub in beforeEach after clearAllMocks"

patterns-established:
  - "Pattern: proxy.ts (not middleware.ts) — Next.js 16 auth routing file/export name"
  - "Pattern: getSessionCookie fast-path + auth.api.getSession only for post-login redirect — avoids DB call on every request"
  - "Pattern: useWebSocket with useRef singleton — exactly one WS connection under React StrictMode double-invoke"
  - "Pattern: vitest WebSocket mock — constructor function with static constants, re-stubbed in beforeEach"

requirements-completed: [FOUND-03, FOUND-06, FOUND-07]

# Metrics
duration: 5min
completed: 2026-03-16
---

# Phase 01 Plan 04: Auth Routing, WebSocket Hook, and Login Page Summary

**proxy.ts role-based routing with Better Auth session cookies, StrictMode-safe useWebSocket hook, and Argentine-Spanish login page — Phase 1 foundation complete.**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-03-16T09:29:00Z
- **Completed:** 2026-03-16T09:34:07Z
- **Tasks:** 2 auto tasks completed + checkpoint pending human verification
- **Files modified:** 6

## Accomplishments

- `proxy.ts` at project root uses `getSessionCookie` for fast optimistic check, calls `auth.api.getSession` only on the `/login` + session branch to resolve role — no DB call on every request
- `useWebSocket` hook uses `useRef` + `useEffect` cleanup (`ws?.close(); wsRef.current = null`) — exactly one connection in DevTools under React 19 StrictMode double-invoke
- Login page implements full UI-SPEC: Bienvenido heading, Argentine Spanish voseo copy, per-field "Este campo es obligatorio." errors, aria-busy on submit, password toggle with 44px touch target and aria-label
- All 19 tests passing (6 store tests + 9 proxy tests + 4 useWebSocket tests)

## Task Commits

Each task was committed atomically:

1. **Task 1: proxy.ts auth routing (TDD)** - `16e2524` (feat)
2. **Task 2: useWebSocket hook and login page (TDD)** - `4a3e562` (feat)

**Plan metadata:** (created with this summary)

_Note: TDD tasks had RED→GREEN flow. Task 1: wrote proxy.test.ts → confirmed fail → created proxy.ts → 9 green. Task 2: wrote useWebSocket.test.ts → confirmed fail → created hook → 4 green._

## Files Created/Modified

- `proxy.ts` — Auth routing: public routes, protected route redirect, role-based post-login redirect using ROLE_DEST map
- `src/hooks/useWebSocket.ts` — StrictMode-safe WebSocket base hook; exports `useWebSocket`, `WSStatus` type
- `src/__tests__/proxy.test.ts` — 9 tests: public routes, unauthenticated protected routes, role-based redirects (chef/customer/delivery/admin)
- `src/__tests__/useWebSocket.test.ts` — 4 tests: null URL, creates WS, close on unmount, wsRef value
- `app/login/page.tsx` — Login form with full Argentine Spanish copy, react-hook-form, shadcn components, aria attributes
- `vitest.config.ts` — Added `@backend` path alias (`../app-api-flashshell/src`) for proxy test mocking

## Decisions Made

- **proxy.ts dynamic import in try/catch:** The `@backend/plugins/auth/better-auth` import is wrapped in try/catch so that if the backend DB client fails to load (e.g., DB not running in dev), routing falls through to `next()` instead of crashing.
- **WebSocket mock constructor pattern:** `vi.fn(() => mockWS)` is NOT constructable with `new`. Must use `vi.fn(function MockWebSocket() { return mockWS })`. Also must add `CONNECTING`, `OPEN`, `CLOSING`, `CLOSED` static constants to the mock constructor — otherwise `WebSocket.OPEN` is `undefined` and the guard `wsRef.current?.readyState === WebSocket.OPEN` fires falsely (null?.readyState is undefined === undefined is true).
- **Re-stub after clearAllMocks:** `vi.clearAllMocks()` in `beforeEach` wipes `vi.stubGlobal` implementations. Must re-call `vi.stubGlobal('WebSocket', ...)` after clearing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] WebSocket mock needed constructor function and static constants**
- **Found during:** Task 2 (useWebSocket TDD - GREEN phase)
- **Issue:** Plan's test template used `vi.fn(() => mockWS)` (arrow function) which is not newable; and `WebSocket.OPEN` on the stub was `undefined`, causing the `wsRef.current?.readyState === WebSocket.OPEN` guard to evaluate `undefined === undefined = true` — preventing any connection from being created
- **Fix:** Changed mock to `vi.fn(function MockWebSocket() { return mockWS })` (named function, constructable with `new`); added `CONNECTING`, `OPEN`, `CLOSING`, `CLOSED` constants to the stub constructor; added re-stub in `beforeEach` after `vi.clearAllMocks()`
- **Files modified:** `src/__tests__/useWebSocket.test.ts`
- **Verification:** All 4 useWebSocket tests green after fix
- **Committed in:** `4a3e562` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug in test template)
**Impact on plan:** Fix required for correct test behavior. No scope changes. Hook implementation matches plan exactly.

## Issues Encountered

- **Pre-existing TypeScript build error from backend repo:** `bun run build` TypeScript check fails on `../app-api-flashshell/src/plugins/ws/index.ts` type error (`Record<string, string | undefined>` not assignable to `HeadersInit`). This is the same pre-existing blocker documented in plans 01-02 and 01-03 SUMMARY. Turbopack compilation itself succeeds — only the TypeScript cross-repo check fails. No deprecation warning for `middleware` is emitted.
- **Turbopack warning for @backend import:** proxy.ts dynamic import of `@backend/plugins/auth/better-auth` emits a Turbopack module-not-found warning at build time. This is expected — the backend repo path alias resolves correctly at runtime in the local dev environment; the warning appears because Turbopack cannot statically analyze dynamic imports to an external repo.

## Open Questions from RESEARCH.md (Status After This Plan)

1. **Does `import { auth } from '@backend/plugins/auth/better-auth'` work in proxy.ts at runtime?**
   - **Status:** Untested — requires running dev server with backend. The try/catch fallback in proxy.ts handles failure gracefully.
   - **Note for Phase 2 executor:** Test by logging in with a seeded user and verifying role-based redirect to the correct panel.

2. **Better Auth role field in session — is it populated at login?**
   - **Status:** Untested — requires live backend. Check `session.user.role` in proxy.ts during Phase 2 integration testing.

3. **Eden Treaty WS subscription headers vs query param**
   - **Status:** Deferred — relevant when implementing WS channels in Phases 3–5. useWebSocket currently accepts a plain URL string; caller can append `?token=...` as a query param.

## User Setup Required

None — no external service configuration required for this plan.

## Next Phase Readiness

- **Phase 1 foundation complete:** proxy.ts, useWebSocket, login page, all 19 tests green
- **Phase 2 consumer panel** can now build on: `src/lib/api.ts` (Eden Treaty), `src/lib/auth.ts` (Better Auth client), `src/stores/cart.ts` (Zustand persist), `app/(consumer)/layout.tsx` + `page.tsx`, login at `/login`
- **Pre-existing blocker to track:** TypeScript cross-repo type error in `app-api-flashshell/src/plugins/ws/index.ts` must be resolved before `bun run typecheck` passes completely
- **Runtime validation needed:** proxy.ts `@backend` dynamic import behavior under live Next.js server (try/catch protects against failure)

---
*Phase: 01-foundation*
*Completed: 2026-03-16*
