# Testing

## Current State

**No testing framework is configured.** This is a fresh Create Next App scaffold with zero test infrastructure.

- No test runner (Jest, Vitest, Playwright, Cypress)
- No test files exist
- No test scripts in `package.json`
- No mock utilities or fixtures

## Expected Setup (When Added)

### Recommended Stack for Next.js App Router

| Layer | Tool |
|-------|------|
| Unit/Component | Vitest + React Testing Library |
| E2E | Playwright |
| Mocking | `vi.mock()` (Vitest built-in) |

### Expected File Organization

```
__tests__/              # Unit and component tests
  components/
    Button.test.tsx
  hooks/
    useAuth.test.ts
  utils/
    helpers.test.ts
e2e/                    # Playwright E2E tests
  auth.spec.ts
  navigation.spec.ts
```

### Expected Naming Conventions

- Unit tests: `*.test.ts` or `*.test.tsx`
- E2E tests: `*.spec.ts`
- Co-location with source or in `__tests__/` directory

## Linting

ESLint is configured (`eslint-config-next/core-web-vitals`) but no test-specific lint rules exist yet.

## Notes for Planning

- Testing should be added early — retrofitting tests onto a large codebase is painful
- App Router Server Components require different testing strategies than client components
- Consider adding Vitest config as part of initial project setup phase

---
*Mapped: 2026-03-15*
