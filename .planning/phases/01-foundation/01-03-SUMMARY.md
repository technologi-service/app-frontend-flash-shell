---
phase: 01-foundation
plan: 03
subsystem: ui
tags: [shadcn, tailwind, tailwind-v4, dark-mode, route-groups, next-app-router, zinc]

# Dependency graph
requires:
  - phase: 01-foundation-01
    provides: Next.js project scaffold with src/ directory, tsconfig paths, and bun setup

provides:
  - Shadcn/UI installed via canary CLI on Tailwind 4 (zinc palette, class dark mode)
  - Button, Input, Label, Card, Form components in src/components/ui/
  - globals.css with @theme inline and .dark {} class CSS variables
  - Four Route Groups: (consumer), (kitchen), (delivery), (admin) with isolated layouts
  - KitchenLayout with forced dark mode (className="dark min-h-screen bg-zinc-950 text-zinc-50")
  - Placeholder pages at /, /kitchen, /delivery, /admin

affects:
  - 01-foundation-04 (login page uses shadcn Button, Input, Label, Card, Form)
  - Phase 02 consumer panel (renders within ConsumerLayout)
  - Phase 03 KDS panel (renders within KitchenLayout forced dark)
  - Phase 04 delivery panel (renders within DeliveryLayout)
  - Phase 05 admin panel (renders within AdminLayout)

# Tech tracking
tech-stack:
  added:
    - shadcn/ui (canary) — component CLI and components
    - tw-animate-css — animation utilities (installed by shadcn)
    - react-hook-form — form state management (installed by shadcn form component)
    - @hookform/resolvers — zod integration for react-hook-form (installed by shadcn)
    - zod — schema validation (installed by shadcn form component)
  patterns:
    - Shadcn canary init required for Tailwind 4 projects (generates @theme inline format)
    - Class-based dark mode via .dark CSS class (not @media prefers-color-scheme)
    - Route Groups for actor-panel isolation — layouts share no state across panels
    - KDS forced dark: className="dark ..." on layout wrapper, no user preference override
    - Route Group pages at URL-segment subdirectories within group (e.g. (kitchen)/kitchen/page.tsx for /kitchen)

key-files:
  created:
    - components.json (shadcn config: zinc base, cssVariables, no tailwind.config.js)
    - src/components/ui/button.tsx
    - src/components/ui/input.tsx
    - src/components/ui/label.tsx
    - src/components/ui/card.tsx
    - src/components/ui/form.tsx
    - src/lib/utils.ts (shadcn cn utility)
    - app/(consumer)/layout.tsx (ConsumerLayout wrapper)
    - app/(consumer)/page.tsx (placeholder: Panel Consumer — Fase 2)
    - app/(kitchen)/layout.tsx (KitchenLayout with forced dark class)
    - app/(kitchen)/kitchen/page.tsx (placeholder: Panel Cocina — Fase 3, at /kitchen)
    - app/(delivery)/layout.tsx (DeliveryLayout wrapper)
    - app/(delivery)/delivery/page.tsx (placeholder: Panel Delivery — Fase 4, at /delivery)
    - app/(admin)/layout.tsx (AdminLayout wrapper)
    - app/(admin)/admin/page.tsx (placeholder: Panel Admin — Fase 5, at /admin)
  modified:
    - app/globals.css (added @theme inline block, .dark class vars, removed legacy media query)
    - app/page.tsx (replaced Next.js template with re-export from (consumer)/page)

key-decisions:
  - "Route Group pages at URL-segment subdirectories: (kitchen)/kitchen/page.tsx resolves to /kitchen — prevents parallel page conflict (all groups cannot export page.tsx at root)"
  - "shadcn@canary init --base-color zinc --css-variables — no --style flag in this canary version"
  - "Removed legacy @media prefers-color-scheme dark block from globals.css — class-based only per UI-SPEC.md"
  - "app/page.tsx replaced with re-export from (consumer)/page to avoid ambiguous root route"

patterns-established:
  - "Pattern: Route Group layout isolation — each actor panel has its own layout.tsx, no shared provider state"
  - "Pattern: KDS forced dark — apply className='dark ...' to layout wrapper div, not html or body tag"
  - "Pattern: shadcn on Tailwind 4 — use canary CLI, @theme inline in globals.css, .dark class block"

requirements-completed: [FOUND-04, FOUND-05]

# Metrics
duration: 5min
completed: 2026-03-16
---

# Phase 01 Plan 03: Shadcn/UI and Route Group Scaffold Summary

**Shadcn/UI canary installed with zinc palette on Tailwind 4, four actor Route Groups scaffolded with isolated layouts including forced dark mode for the KDS kitchen panel.**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-03-16T09:20:16Z
- **Completed:** 2026-03-16T09:24:41Z
- **Tasks:** 2
- **Files modified:** 15

## Accomplishments

- Shadcn/UI initialized via `bunx shadcn@canary init` on Tailwind 4 — generates `@theme inline` CSS format with zinc palette and class-based dark mode (`.dark {}` block)
- Button, Input, Label, Card, Form components installed into `src/components/ui/` — ready for plan 04 login page
- Four Route Groups scaffolded: `(consumer)` at `/`, `(kitchen)` at `/kitchen`, `(delivery)` at `/delivery`, `(admin)` at `/admin`
- Kitchen layout applies `className="dark min-h-screen bg-zinc-950 text-zinc-50"` — forced dark mode with no flash or media query dependency

## Task Commits

Each task was committed atomically:

1. **Task 1: Install shadcn/ui canary with zinc palette** - `97b49a9` (feat)
2. **Task 2: Scaffold four Route Groups with isolated layouts** - `bdbaae4` (feat)

**Plan metadata:** (created with this summary)

## Files Created/Modified

- `components.json` — Shadcn config: style=new-york, baseColor=zinc, cssVariables=true
- `app/globals.css` — @theme inline block with shadcn CSS variables; .dark class block; removed legacy @media prefers-color-scheme
- `src/components/ui/button.tsx` — shadcn Button component
- `src/components/ui/input.tsx` — shadcn Input component
- `src/components/ui/label.tsx` — shadcn Label component
- `src/components/ui/card.tsx` — shadcn Card component
- `src/components/ui/form.tsx` — shadcn Form component (react-hook-form wrapper)
- `src/lib/utils.ts` — shadcn cn() utility (clsx + tailwind-merge)
- `app/(consumer)/layout.tsx` — ConsumerLayout: min-h-screen bg-zinc-50 text-zinc-900
- `app/(consumer)/page.tsx` — Consumer placeholder at /
- `app/(kitchen)/layout.tsx` — KitchenLayout: forced dark, bg-zinc-950 text-zinc-50
- `app/(kitchen)/kitchen/page.tsx` — Kitchen placeholder at /kitchen
- `app/(delivery)/layout.tsx` — DeliveryLayout: min-h-screen bg-zinc-50 text-zinc-900
- `app/(delivery)/delivery/page.tsx` — Delivery placeholder at /delivery
- `app/(admin)/layout.tsx` — AdminLayout: min-h-screen bg-zinc-50 text-zinc-900
- `app/(admin)/admin/page.tsx` — Admin placeholder at /admin
- `app/page.tsx` — Replaced Next.js template with re-export from (consumer)/page

## Decisions Made

- **Route Group page location:** Pages in (kitchen), (delivery), (admin) Route Groups placed in named subdirectories (`(kitchen)/kitchen/page.tsx`) rather than directly in the group root. Direct placement causes a Next.js parallel page conflict since multiple Route Groups would all resolve to `/`. Named subdirectories give each actor their own URL segment.
- **shadcn@canary flag set:** The canary version does not support `--style` flag — only `--base-color` and `--css-variables`. Ran `bunx shadcn@canary init --base-color zinc --css-variables --yes`.
- **Removed legacy media query:** Cleaned up the old `@media (prefers-color-scheme: dark)` block from globals.css (kept from original Next.js template). Class-based dark mode is the only strategy per UI-SPEC.md.
- **Root page.tsx:** Replaced Next.js boilerplate with a re-export of `(consumer)/page` to keep consumer panel as the root entry.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Route Group pages relocated to URL-segment subdirectories**
- **Found during:** Task 2 (Scaffold Route Groups)
- **Issue:** Plan specified `app/(kitchen)/page.tsx`, `app/(delivery)/page.tsx`, `app/(admin)/page.tsx` — but all three resolve to `/` in Next.js, causing a fatal "two parallel pages that resolve to the same path" build error
- **Fix:** Created `app/(kitchen)/kitchen/page.tsx` (resolves to `/kitchen`), `app/(delivery)/delivery/page.tsx` (resolves to `/delivery`), `app/(admin)/admin/page.tsx` (resolves to `/admin`). Route Group layouts still wrap these correctly.
- **Files modified:** Created subdirectory pages; deleted conflicting root pages
- **Verification:** `bun run build` Turbopack step compiled successfully (no route conflict errors)
- **Committed in:** `bdbaae4` (Task 2 commit)

**2. [Rule 1 - Bug] Removed duplicate @apply statements from globals.css**
- **Found during:** Task 1 (shadcn init cleanup)
- **Issue:** shadcn canary init appended `@layer base` block but the file already had `@apply border-border` and `@apply bg-background` entries, resulting in duplicate applies
- **Fix:** Deduplicated to single `@apply border-border outline-ring/50` and `@apply bg-background text-foreground`
- **Files modified:** `app/globals.css`
- **Verification:** globals.css has clean single-apply statements
- **Committed in:** `97b49a9` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs)
**Impact on plan:** Both fixes required for correct operation. No scope creep. Route structure still matches CONTEXT.md URL design (`/kitchen`, `/delivery`, `/admin`).

## Issues Encountered

- **shadcn canary build output in globals.css:** shadcn init appended its `.dark {}` block AFTER the old legacy media query block rather than replacing it. The old block was manually removed and duplicates cleaned up.
- **TypeScript build errors from backend cross-repo import:** `bun run build` fails TypeScript check due to `../app-api-flashshell/src/plugins/ws/index.ts` type error. This is a pre-existing issue from plan 01-02 (Eden Treaty elysia version mismatch documented in STATE.md blockers). Turbopack compilation itself succeeds — only the TypeScript check fails due to backend code.

## User Setup Required

None — no external service configuration required for this plan.

## Next Phase Readiness

- Shadcn Button, Input, Label, Card, Form are ready for plan 04 (login page implementation)
- All four Route Group layouts are in place for Phase 2–5 actor panels
- Kitchen layout forced dark mode is ready for Phase 3 KDS implementation
- Pre-existing blocker: TypeScript errors from backend cross-repo import (`app-api-flashshell/src/plugins/ws/index.ts`) need to be resolved in plan 01-02 before full typecheck passes

---
*Phase: 01-foundation*
*Completed: 2026-03-16*
