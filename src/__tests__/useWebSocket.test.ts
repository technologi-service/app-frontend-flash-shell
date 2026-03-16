import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useWebSocket } from '@/hooks/useWebSocket'

// WebSocket state constants
const WS_CONNECTING = 0
const WS_OPEN = 1

// Mock WebSocket
const mockClose = vi.fn()
const mockWS = {
  readyState: WS_CONNECTING,
  close: mockClose,
  onopen: null as unknown,
  onerror: null as unknown,
  onclose: null as unknown,
}

function makeMockWebSocket() {
  // Must be a real constructor function (callable with new) not just vi.fn(() => ...)
  const ctor = vi.fn(function MockWebSocket() {
    return mockWS
  }) as unknown as typeof WebSocket
  // Add WebSocket state constants so guards in the hook work correctly
  ;(ctor as unknown as Record<string, number>).CONNECTING = WS_CONNECTING
  ;(ctor as unknown as Record<string, number>).OPEN = WS_OPEN
  ;(ctor as unknown as Record<string, number>).CLOSING = 2
  ;(ctor as unknown as Record<string, number>).CLOSED = 3
  return ctor
}

vi.stubGlobal('WebSocket', makeMockWebSocket())

describe('useWebSocket', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockWS.readyState = WS_CONNECTING
    // Re-stub after clearAllMocks wipes the implementation; include constants
    vi.stubGlobal('WebSocket', makeMockWebSocket())
  })

  it('does not create a WebSocket when url is null', () => {
    renderHook(() => useWebSocket(null))
    expect(WebSocket).not.toHaveBeenCalled()
  })

  it('creates a WebSocket when url is provided', () => {
    renderHook(() => useWebSocket('ws://localhost/test'))
    expect(WebSocket).toHaveBeenCalledWith('ws://localhost/test')
  })

  it('calls ws.close() on unmount', () => {
    const { unmount } = renderHook(() => useWebSocket('ws://localhost/test'))
    unmount()
    expect(mockClose).toHaveBeenCalledTimes(1)
  })

  it('returns wsRef with current connection', () => {
    const { result } = renderHook(() => useWebSocket('ws://localhost/test'))
    expect(result.current.wsRef.current).toBe(mockWS)
  })
})
