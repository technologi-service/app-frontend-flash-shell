# Technology Stack

**Analysis Date:** 2026-03-15

## Languages

**Primary:**
- TypeScript 5 - All source code in `app/` directory and configuration files

**Secondary:**
- JavaScript - ESLint configuration in ESM format

## Runtime

**Environment:**
- Node.js (version compatible with Next.js 16.1.6)

**Package Manager:**
- Bun - Primary package manager
- Lockfile: `bun.lock` (present)

## Frameworks

**Core:**
- Next.js 16.1.6 - React meta-framework for production
- React 19.2.3 - UI component library
- React DOM 19.2.3 - React rendering for web

**Styling:**
- Tailwind CSS 4 - Utility-first CSS framework
- @tailwindcss/postcss 4 - PostCSS plugin for Tailwind

**Development & Quality:**
- TypeScript 5 - Type safety for JavaScript
- ESLint 9 - JavaScript/TypeScript linting
- eslint-config-next 16.1.6 - Next.js-specific ESLint rules

## Key Dependencies

**Critical:**
- next 16.1.6 - Server-side rendering, static generation, API routes
- react 19.2.3 - Component framework
- react-dom 19.2.3 - DOM rendering

**Build & Development:**
- @tailwindcss/postcss 4 - CSS generation and optimization
- tailwindcss 4 - CSS utility class framework
- typescript 5 - Type checking and compilation
- @types/node 20 - Node.js type definitions
- @types/react 19 - React type definitions
- @types/react-dom 19 - React DOM type definitions

**Code Quality:**
- eslint 9 - Linting engine
- eslint-config-next 16.1.6 - Next.js ESLint configuration with core web vitals rules

## Configuration

**Environment:**
- No environment variables currently configured
- `.env*` files in `.gitignore` - environment files are not committed

**Build:**
- `next.config.ts` - Next.js configuration (minimal, no custom config)
- `tsconfig.json` - TypeScript compiler configuration
  - Target: ES2017
  - Module: ESNext
  - Strict mode enabled
  - Path alias: `@/*` maps to root directory
- `postcss.config.mjs` - PostCSS configuration for Tailwind CSS
- `eslint.config.mjs` - ESLint flat config with Next.js rules

## Fonts

**Google Fonts:**
- Geist (sans-serif) - Loaded via `next/font/google`
- Geist Mono - Loaded via `next/font/google`
- Loaded in `app/layout.tsx` with CSS variables

## Platform Requirements

**Development:**
- Bun runtime for running dev server and build tools
- Node.js compatible environment
- Modern browser support (TypeScript target ES2017)

**Production:**
- Vercel platform (recommended deployment target per README)
- Node.js-compatible runtime environment
- Support for Next.js 16.1.6 features (Server Components, App Router)

---

*Stack analysis: 2026-03-15*
