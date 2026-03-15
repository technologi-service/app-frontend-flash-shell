# Architecture

**Analysis Date:** 2026-03-15

## Pattern Overview

**Overall:** Next.js App Router with Server-Side Rendering (SSR)

**Key Characteristics:**
- Single-page application using Next.js 16.1.6 with React 19
- App Router (not Pages Router) - modern file-based routing system
- Server-side rendering with client-side hydration
- Minimal configuration with sensible defaults
- CSS-in-JS via Tailwind CSS with PostCSS v4

## Layers

**Application Layer:**
- Purpose: React components and page rendering
- Location: `app/`
- Contains: Layout components, page components, global styles
- Depends on: React, Next.js, Tailwind CSS
- Used by: Next.js runtime

**Styling Layer:**
- Purpose: Global and component styling
- Location: `app/globals.css`
- Contains: Tailwind CSS imports, CSS custom properties, responsive styles
- Depends on: Tailwind CSS
- Used by: All components via className attributes

**Static Assets:**
- Purpose: Public resources served directly by the web server
- Location: `public/`
- Contains: SVG images, static files
- Depends on: None
- Used by: Components and HTML via `next/image`

## Data Flow

**Initial Page Load:**

1. Browser requests `/` (root path)
2. Next.js routing resolves to `app/page.tsx` (default route)
3. Server executes `RootLayout` from `app/layout.tsx`
4. Layout wraps page component, applies metadata from `Metadata` export
5. HTML is rendered server-side
6. CSS is injected via Tailwind CSS PostCSS
7. React components hydrate on client
8. Page becomes interactive

**Component Rendering:**

1. `RootLayout` provides base HTML structure and font configuration
2. `Home` page component imports and uses Next.js `Image` component
3. Tailwind CSS classes applied via `className` props
4. Static assets referenced from `public/` directory

**State Management:**
- No centralized state management (Redux, Zustand, etc.)
- Component-level state via React hooks can be added as needed
- Currently stateless - single home page with static content

## Key Abstractions

**RootLayout Component:**
- Purpose: Wraps all pages with shared HTML structure, fonts, and metadata
- File: `app/layout.tsx`
- Pattern: React Server Component (default in App Router)
- Responsibilities: DOM structure, font loading, global metadata

**Home Page Component:**
- Purpose: Renders the root page content
- File: `app/page.tsx`
- Pattern: React Server Component with client-side markup
- Responsibilities: Landing page UI, external links, branding

**Font Configuration:**
- Purpose: Optimizes Google Fonts with CSS variables
- Files: Imported in `app/layout.tsx`
- Pattern: Next.js `next/font/google` for automatic font optimization
- Variables: `--font-geist-sans`, `--font-geist-mono`

## Entry Points

**Server Entry Point:**
- Location: `app/layout.tsx`
- Triggers: Every page load (wraps all routes)
- Responsibilities: Root HTML structure, font setup, metadata, children rendering

**Client Entry Point:**
- Location: `app/page.tsx`
- Triggers: Navigation to `/` root path
- Responsibilities: Home page content, links, call-to-actions

## Error Handling

**Strategy:** Not yet implemented

**Current State:**
- No custom error handling in place
- Next.js default error pages shown for 404 and 500 errors
- Could add `app/error.tsx` for custom error UI
- Could add `app/not-found.tsx` for 404 handling

## Cross-Cutting Concerns

**Logging:**
- Not configured. Could add browser console logging or external service.

**Validation:**
- Not applicable yet. Form/input validation would use standard React patterns.

**Authentication:**
- Not implemented. App is publicly accessible with no auth layer.

**Security:**
- No CSRF or authorization middleware
- External links open in new tabs with `target="_blank"` and `rel="noopener noreferrer"`
- CSP headers not configured (could be added in `next.config.ts`)

---

*Architecture analysis: 2026-03-15*
