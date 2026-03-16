import { createAuthClient } from 'better-auth/client'

/**
 * Better Auth frontend client.
 * Mirrors the backend Better Auth config for login, logout, and session reads.
 *
 * Usage:
 *   Login:  authClient.signIn.email({ email, password })
 *   Logout: authClient.signOut()
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL!,
})
