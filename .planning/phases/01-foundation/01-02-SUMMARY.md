---
phase: 01-foundation
plan: 02
subsystem: api
tags: [eden-treaty, better-auth, zustand, elysia, typescript, state-management]

# Dependency graph
requires:
  - phase: 01-01
    provides: src/ skeleton with tsconfig path aliases (@/* → ./src/*, @backend/* → ../app-api-flashshell/src/*)

provides:
  - Eden Treaty client typed against backend App (src/lib/api.ts)
  - Better Auth frontend client (src/lib/auth.ts)
  - Zustand cart store with localStorage persistence (src/stores/cart.ts)
  - Zustand session store for user identity (src/stores/session.ts)
  - 6 passing unit tests for both stores

affects:
  - All panels (phases 2–5) that import api from @/lib/api
  - Login panel (phase 1) that uses authClient from @/lib/auth
  - Consumer panel (phase 2) that uses useCartStore
  - All panels that use useSessionStore for user identity and role

# Tech tracking
tech-stack:
  added:
    - "@elysiajs/eden@1.4.8 — Eden Treaty HTTP + WS client"
    - "elysia@1.4.27 (devDep, exact pin) — type source for Eden Treaty"
    - "better-auth@1.5.5 — frontend auth session client"
    - "zustand@5.0.12 — cart and session state"
    - "jose@6.2.1 — JWT decode utility"
    - "server-only@0.0.1 — guard server-only modules"
  patterns:
    - "Eden Treaty single import point: all panels import api from @/lib/api, never call fetch() directly"
    - "elysia devDep exact pin: version MUST match backend exactly (1.4.27) for type inference"
    - "Zustand with persist: flashshell-cart localStorage key for cart persistence"
    - "Zustand without persist: session store is ephemeral (lost on refresh, re-hydrated from cookie)"
    - "TDD: test file created first, RED confirmed, then GREEN implementation"

key-files:
  created:
    - src/lib/api.ts
    - src/lib/auth.ts
    - src/stores/cart.ts
    - src/stores/session.ts
    - src/__tests__/stores.test.ts
  modified:
    - package.json (new dependencies)
    - tsconfig.json (elysia path alias for cross-repo type resolution)
    - ../app-api-flashshell/src/index.ts (added export type App = typeof app)

key-decisions:
  - "elysia devDep path alias: added 'elysia' and 'elysia/*' path aliases in tsconfig.json to force TypeScript to resolve elysia from frontend node_modules, avoiding duplicate declaration errors from cross-repo type traversal"
  - "App export added to backend index.ts: backend had no App type export, required for Eden Treaty inference; export type App = typeof app added as type-only export"
  - "Cart persist key: flashshell-cart (per plan) stored in localStorage via Zustand persist middleware"
  - "Session user role typed as union: customer | chef | delivery | admin (matches backend role values)"

patterns-established:
  - "Pattern 1 (API): All HTTP/WS calls go through api from @/lib/api — no direct fetch() usage anywhere"
  - "Pattern 2 (Auth): authClient from @/lib/auth for signIn/signOut; never re-declare createAuthClient"
  - "Pattern 3 (State): useCartStore in Client Components only; never in Server Components"
  - "Pattern 4 (Types): Backend types imported via @backend/index — type-only, no runtime code bundled"

requirements-completed: [FOUND-01, FOUND-02]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 01 Plan 02: API Client and State Stores Summary

**Eden Treaty client typed against backend App via @backend/index path alias, Better Auth frontend client, and Zustand cart/session stores with 6 passing TDD tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T09:20:06Z
- **Completed:** 2026-03-16T09:23:57Z
- **Tasks:** 2
- **Files modified:** 8 (5 created, 3 modified)

## Accomplishments

- Eden Treaty `api` client created with `treaty<App>()` — all frontend HTTP calls go through one typed entry point
- Better Auth `authClient` created — login/logout/session API ready for Phase 1 login page
- Zustand cart store with `persist` middleware using `flashshell-cart` localStorage key
- Zustand session store holding `{ id, role, name }` for user identity across panels
- 6 TDD unit tests passing: 4 cart (add/dedup/remove/clear) + 2 session (setUser/clearUser)

## Task Commits

Each task was committed atomically:

1. **Task 1: Install dependencies and create api.ts + auth.ts** — already in `97b49a9` (feat: shadcn/ui commit also included api.ts and auth.ts from prior execution)
2. **Task 2: Zustand stores (TDD)** — `0a29eac` (feat)

Note: Task 1 files (src/lib/api.ts, src/lib/auth.ts, package.json, tsconfig.json) were found already committed in `97b49a9` from a prior partial execution. The elysia path alias to tsconfig.json and the App export to the backend were added fresh in this execution.

## Files Created/Modified

- `src/lib/api.ts` — Eden Treaty client: `export const api = treaty<App>(NEXT_PUBLIC_API_URL!)`
- `src/lib/auth.ts` — Better Auth frontend client: `export const authClient = createAuthClient({ baseURL })`
- `src/stores/cart.ts` — Zustand cart store with persist middleware, `flashshell-cart` localStorage key
- `src/stores/session.ts` — Zustand session store for user identity (id, role, name)
- `src/__tests__/stores.test.ts` — 6 unit tests for both stores
- `package.json` — Added @elysiajs/eden, better-auth, zustand, jose, server-only; elysia@1.4.27 devDep
- `tsconfig.json` — Added elysia path alias for cross-repo type resolution
- `../app-api-flashshell/src/index.ts` — Added `export type App = typeof app`

## Decisions Made

- **elysia path alias in tsconfig.json**: TypeScript traverses the `@backend/index` import into the backend repo, which uses its own `elysia` installation. This creates two separate elysia type declarations that are structurally incompatible. Adding `"elysia": ["./node_modules/elysia/dist/index.d.ts"]` in tsconfig paths forces TypeScript to use the frontend's elysia for all cross-repo type resolution.

- **App export in backend index.ts**: The backend's `src/index.ts` had no `App` type export (the app instance was stored in local `const app`, not exported). Added `export type App = typeof app` as the Eden Treaty convention requires. Committed to the backend repo separately.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added `export type App` to backend index.ts**
- **Found during:** Task 1 (typecheck verification)
- **Issue:** `src/lib/api.ts` line 2 `TS2305: Module '@backend/index' has no exported member 'App'` — backend had no App type export
- **Fix:** Added `export type App = typeof app` to `/home/maverick/proyectos/dark-kitchen/app-api-flashshell/src/index.ts`
- **Files modified:** `../app-api-flashshell/src/index.ts`
- **Verification:** `TS2305` error resolved; App type is now importable
- **Committed in:** `8710733` (backend repo commit)

**2. [Rule 3 - Blocking] Added elysia path alias to tsconfig.json to fix cross-repo type conflict**
- **Found during:** Task 1 (typecheck verification after fixing App export)
- **Issue:** `TS2344: Type 'Elysia<...>' does not satisfy constraint` — TypeScript resolved elysia from both backend and frontend node_modules, producing two incompatible declarations
- **Fix:** Added `"elysia": ["./node_modules/elysia/dist/index.d.ts"]` and `"elysia/*": ["./node_modules/elysia/dist/*"]` to tsconfig paths
- **Files modified:** `tsconfig.json`
- **Verification:** No frontend `src/` errors in typecheck; `bun run typecheck` produces only one pre-existing backend WS plugin error
- **Committed in:** `97b49a9` (already present in prior execution's commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 blocking)
**Impact on plan:** Both fixes required for correct cross-repo type inference. No scope creep — both directly enable the Eden Treaty type safety requirement (FOUND-02).

## Issues Encountered

- **Pre-existing backend TS error**: `../app-api-flashshell/src/plugins/ws/index.ts(19,51): error TS2769` — type incompatibility in backend WS plugin headers. This is a pre-existing issue in the backend unrelated to plan 01-02. The acceptance criteria allows for backend errors; only frontend `src/` is clean.
- **Task 1 files pre-committed**: `src/lib/api.ts`, `src/lib/auth.ts`, and packages were already committed in `97b49a9` from a prior partial execution of this plan. Verified content matches plan specification exactly. Task 2 (stores) was the remaining work.

## User Setup Required

None — no external service configuration required for this plan.

## Next Phase Readiness

- Eden Treaty `api` client ready; all panels can import from `@/lib/api`
- Better Auth `authClient` ready; login page (plan 01-04) can use `authClient.signIn.email()`
- Cart and session stores ready; consumer and kitchen panels can use them in Phase 2
- TypeScript type inference active: accessing nonexistent `api` routes produces TS compile errors (FOUND-02 satisfied)

---
*Phase: 01-foundation*
*Completed: 2026-03-16*

## Self-Check: PASSED

- FOUND: src/lib/api.ts
- FOUND: src/lib/auth.ts
- FOUND: src/stores/cart.ts
- FOUND: src/stores/session.ts
- FOUND: src/__tests__/stores.test.ts
- FOUND commit: 0a29eac (Task 2 stores)
- Backend commit 8710733 in app-api-flashshell repo (separate repo, not in frontend git log — expected)
