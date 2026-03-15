# Phase 1: Foundation - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Set up the shared infrastructure every actor panel builds on: type-safe Eden Treaty API client, auth routing middleware, Route Groups scaffolded with isolated layouts and Providers, Shadcn/UI on Tailwind 4, Zustand and WebSocket base patterns. No feature code — this phase produces the correct scaffold, not user-facing functionality.

**Also in scope:** Login page (`/login`) — a single shared form for all actors that calls the backend auth endpoint and stores the JWT.

**Not in scope:** Consumer menu, cart, order flows, KDS, Delivery, Admin panels — those are Phases 2–5.

</domain>

<decisions>
## Implementation Decisions

### Auth Routing
- Login page is included in Phase 1 — a single `/login` form shared by all actors
- Unauthenticated users land on the consumer menu (`/`) as the public page — no auth required to browse
- Auth is triggered only when a user action requires it (e.g., placing an order — Phase 2)
- After login, the middleware reads the JWT role and auto-redirects:
  - `consumer` → `/`
  - `kitchen` → `/kitchen`
  - `delivery` → `/delivery`
  - `admin` → `/admin`

### Directory Layout
- Create `src/` alongside `app/` — shared application code lives in `src/`, routing in `app/`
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
- Update `tsconfig.json` path alias: `@/*` → `./src/*` (currently points to root)

### Claude's Discretion
- Backend type contract strategy: how to import the Elysia `App` type (path alias to backend repo, private npm package, or local stub for development). Choose whatever is safest given the parallel backend development — STATE.md flags this as a blocker, investigate and resolve.
- Shadcn/UI color palette (neutral base palette — zinc recommended given existing usage in app/page.tsx) and dark mode strategy (class-based recommended for KDS forced-dark panel)
- Exact `middleware.ts` implementation details (JWT decode library choice, edge vs Node runtime)
- Zustand store structure — shape of cart and session stores

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — FOUND-01 through FOUND-07 define exact acceptance criteria for every deliverable in this phase
- `.planning/ROADMAP.md` §Phase 1 — Success criteria (5 observable checkpoints that confirm phase is done)

### Project constraints
- `.planning/PROJECT.md` — Stack constraints (Next.js 15, React 19, Tailwind 4, Bun — no changes), key decisions (Eden Treaty, Route Groups, Zustand, Server Components, Shadcn/UI rationale)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/globals.css`: Tailwind 4 base styles already imported — Shadcn/UI tokens can be added here
- `app/layout.tsx`: Root layout with Geist font setup — will become the shared wrapper; Route Group layouts will be added below it

### Established Patterns
- Path alias `@/*` → currently `./` (root); must be updated to `./src/` after creating src/ dir
- `app/` at root (not `src/app/`) — all Next.js routing files stay in `app/`
- Bun as package manager — use `bun add` / `bun install`, not npm/yarn
- Tailwind 4 via `@tailwindcss/postcss` — already configured in `postcss.config.mjs`

### Integration Points
- `app/layout.tsx`: Add global Providers (Zustand HydrationBoundary if needed) here
- `app/(consumer)/layout.tsx`, `app/(kitchen)/layout.tsx`, etc.: Actor-specific Providers and layouts
- `middleware.ts` at project root: JWT decode + role-based redirect + public route allowlist (`/`, `/login`)
- `src/lib/api.ts`: Single export point for the Eden Treaty client, consumed by all panels

</code_context>

<specifics>
## Specific Ideas

- STATE.md explicitly flags two blockers to resolve during Phase 1:
  1. Backend Elysia exact version — must be confirmed before installing `elysia` dev dep (version mismatch silently breaks Eden Treaty type inference)
  2. Cross-repo type sharing strategy for the `App` type needs validation against actual backend repo structure
- STATE.md also flags: `proxy.ts` vs `middleware.ts` rename in Next.js 16.1.6 — verify correct filename before implementing auth routing
- Existing `app/page.tsx` uses `zinc` palette (bg-zinc-50, text-zinc-600) — Shadcn neutral base should match to avoid visual inconsistency

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-03-15*
