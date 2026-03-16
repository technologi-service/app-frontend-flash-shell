import { treaty } from '@elysiajs/eden'
import type { App } from '@backend/index'

/**
 * Type-safe API client for the FlashShell Elysia backend.
 * The generic <App> ensures that accessing nonexistent routes or fields
 * produces TypeScript compile errors (FOUND-02 smoke test).
 *
 * All panels import from this file — never call fetch() directly.
 */
export const api = treaty<App>(process.env.NEXT_PUBLIC_API_URL!)

// FOUND-02 smoke test: uncommenting the line below must produce TS2339:
// api.nonExistentRoute.get()
