# Code Conventions

## Language & Runtime

- **Language**: TypeScript 5 (strict mode enabled)
- **Runtime**: Node.js / Bun
- **JSX**: `react-jsx` transform (no `import React` needed)

## Naming

| Entity | Convention | Example |
|--------|-----------|---------|
| Files (config) | kebab-case | `eslint.config.mjs`, `next.config.ts` |
| Files (components) | PascalCase (expected) | `Button.tsx`, `Header.tsx` |
| React components | PascalCase default export | `export default function Home()` |
| CSS variables | `--kebab-case` | `--background`, `--font-sans` |
| TypeScript types/interfaces | PascalCase | `Metadata` |
| Variables/functions | camelCase | `geistSans`, `geistMono` |

## TypeScript

- **Strict mode**: `"strict": true` in tsconfig.json
- **Module resolution**: `"bundler"` (Next.js-native)
- **Path alias**: `@/*` maps to project root
- **No `allowJs`-based loose typing** — all files expected to be `.ts`/`.tsx`

## Imports

Current pattern (from `app/layout.tsx`):
```ts
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
```

- Type imports use `import type`
- Side-effect imports (CSS) at end of import block
- No barrel files established yet

## Styling

- **Framework**: Tailwind CSS v4 with PostCSS
- **Entry**: `@import "tailwindcss"` in `app/globals.css`
- **CSS variables**: Defined in `:root` for background/foreground/fonts, overridden in dark mode media query
- **Inline utilities**: All styles applied via Tailwind class strings on JSX elements
- **Fonts**: Loaded via `next/font/google`, exposed as CSS variables (`--font-geist-sans`, `--font-geist-mono`)
- **Dark mode**: Uses `prefers-color-scheme` media query (not Tailwind `dark:` class strategy, though `dark:` classes are used inline)

## Linting

- **ESLint 9** flat config (`eslint.config.mjs`)
- Extends `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`
- No custom rules added yet

## Error Handling

No custom error handling patterns established. Next.js App Router conventions apply:
- `error.tsx` files for route error boundaries (not yet created)
- `not-found.tsx` for 404 handling (not yet created)

## Comments

Minimal — only default boilerplate comments present. No established comment convention yet.

## Component Pattern

```tsx
// Default export, named function
export default function ComponentName({ prop }: { prop: Type }) {
  return (
    <div className="tailwind-classes">
      {/* content */}
    </div>
  );
}
```

No client components (`"use client"`) established yet — all current components are Server Components by default.

---
*Mapped: 2026-03-15*
