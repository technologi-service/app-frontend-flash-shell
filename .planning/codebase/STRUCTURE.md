# Codebase Structure

## Directory Layout

```
app-frontend-flashshell/
├── app/                        # Next.js App Router root
│   ├── layout.tsx              # RootLayout — fonts, metadata, body wrapper
│   ├── page.tsx                # Home page (boilerplate placeholder)
│   ├── globals.css             # Global styles — Tailwind import + CSS vars
│   └── favicon.ico             # App favicon
├── public/                     # Static assets served at /
│   ├── next.svg                # Next.js logo
│   └── vercel.svg              # Vercel logo
├── node_modules/               # Dependencies (managed by bun)
├── .next/                      # Build output (gitignored)
├── eslint.config.mjs           # ESLint 9 flat config
├── next.config.ts              # Next.js config (empty/default)
├── next-env.d.ts               # Next.js TypeScript declarations (auto-generated)
├── package.json                # Project manifest + scripts
├── postcss.config.mjs          # PostCSS config for Tailwind 4
├── tsconfig.json               # TypeScript config
├── bun.lock                    # Bun lockfile
├── skills-lock.json            # Claude Code skills lock
└── README.md                   # Default Next.js readme
```

## Key Locations

| Location | Purpose |
|----------|---------|
| `app/` | All pages and layouts (App Router) |
| `app/layout.tsx` | Root layout — wraps every page |
| `app/page.tsx` | Homepage route (`/`) |
| `app/globals.css` | Global CSS, Tailwind v4 entry point |
| `public/` | Static files served as-is |

## Naming Conventions

- **Files**: kebab-case for config files (`eslint.config.mjs`, `next.config.ts`); PascalCase would apply for components (no custom components yet)
- **Components**: PascalCase default exports (`RootLayout`, `Home`)
- **CSS variables**: kebab-case with `--` prefix (`--background`, `--foreground`, `--font-sans`)
- **Tailwind classes**: utility-first, inline on JSX elements

## Routing (App Router)

| File | Route |
|------|-------|
| `app/page.tsx` | `/` |
| `app/layout.tsx` | Layout for all routes |

No nested routes, API routes, or dynamic segments exist yet — this is a blank-slate Next.js project.

## State of the Codebase

This is a freshly scaffolded Create Next App project. Only the default boilerplate exists:
- No custom components
- No API routes (`app/api/`)
- No custom hooks
- No state management
- No data fetching layer
- All actual application code is yet to be built

---
*Mapped: 2026-03-15*
