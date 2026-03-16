---
phase: 1
slug: foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @testing-library/react |
| **Config file** | `vitest.config.ts` (Wave 0 installs) |
| **Quick run command** | `bun run test --run` |
| **Full suite command** | `bun run test --run && bun run typecheck` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `bun run test --run`
- **After every plan wave:** Run `bun run test --run && bun run typecheck`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 1 | FOUND-01 | type | `bun run typecheck` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 1 | FOUND-02 | type | `bun run typecheck` | ❌ W0 | ⬜ pending |
| 1-02-01 | 02 | 1 | FOUND-03 | unit | `bun run test --run` | ❌ W0 | ⬜ pending |
| 1-02-02 | 02 | 1 | FOUND-04 | unit | `bun run test --run` | ❌ W0 | ⬜ pending |
| 1-03-01 | 03 | 2 | FOUND-05 | smoke | `bun run test --run` | ❌ W0 | ⬜ pending |
| 1-03-02 | 03 | 2 | FOUND-06 | unit | `bun run test --run` | ❌ W0 | ⬜ pending |
| 1-03-03 | 03 | 2 | FOUND-07 | manual | manual | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` — vitest configuration with jsdom environment
- [ ] `src/__tests__/setup.ts` — testing-library setup
- [ ] `package.json` test/typecheck scripts — `bun run test`, `bun run typecheck`
- [ ] `tsconfig.json` path aliases — `@backend/*` alias configured

*Wave 0 must install test infrastructure before any feature tasks run.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Vercel preview deploy reads env vars | FOUND-07 | Requires live Vercel deployment | Deploy preview branch, check NEXT_PUBLIC_API_URL is set and readable in browser network tab |
| Role redirect on `/` | FOUND-03 | Requires seeded DB users | Log in as chef/admin/customer, verify redirect to correct panel without manual nav |
| WebSocket no-leak in React StrictMode | FOUND-06 | Requires DevTools inspection | Mount/unmount WS hook twice in StrictMode, confirm exactly 1 connection in Network tab |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
