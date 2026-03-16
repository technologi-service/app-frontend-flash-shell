import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Mock better-auth/cookies
vi.mock('better-auth/cookies', () => ({
  getSessionCookie: vi.fn(),
}))

// Mock the backend auth module
vi.mock('@backend/plugins/auth/better-auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}))

import { getSessionCookie } from 'better-auth/cookies'
import { auth } from '@backend/plugins/auth/better-auth'

// Import proxy after mocks are set up
const { proxy } = await import('../../proxy')

function makeRequest(pathname: string, hasSession = false) {
  const url = `http://localhost:3000${pathname}`
  const req = new NextRequest(url)
  ;(getSessionCookie as ReturnType<typeof vi.fn>).mockReturnValue(
    hasSession ? 'mock-session-token' : null
  )
  return req
}

describe('proxy auth routing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('allows GET / without session', async () => {
    const req = makeRequest('/', false)
    const res = await proxy(req)
    expect(res.status).not.toBe(307)
  })

  it('allows GET /login without session', async () => {
    const req = makeRequest('/login', false)
    const res = await proxy(req)
    expect(res.status).not.toBe(307)
  })

  it('redirects GET /kitchen without session to /login', async () => {
    const req = makeRequest('/kitchen', false)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('redirects GET /delivery without session to /login', async () => {
    const req = makeRequest('/delivery', false)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('redirects GET /admin without session to /login', async () => {
    const req = makeRequest('/admin', false)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('redirects GET /login with session + chef role to /kitchen', async () => {
    ;(auth.api.getSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { role: 'chef' },
    })
    const req = makeRequest('/login', true)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/kitchen')
  })

  it('redirects GET /login with session + customer role to /', async () => {
    ;(auth.api.getSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { role: 'customer' },
    })
    const req = makeRequest('/login', true)
    const res = await proxy(req)
    expect(res.headers.get('location')).toMatch(/\/$/)
  })

  it('redirects GET /login with session + delivery role to /delivery', async () => {
    ;(auth.api.getSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { role: 'delivery' },
    })
    const req = makeRequest('/login', true)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/delivery')
  })

  it('redirects GET /login with session + admin role to /admin', async () => {
    ;(auth.api.getSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { role: 'admin' },
    })
    const req = makeRequest('/login', true)
    const res = await proxy(req)
    expect(res.headers.get('location')).toContain('/admin')
  })
})
