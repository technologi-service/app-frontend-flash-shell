'use client'
import { useEffect, useRef, useCallback } from 'react'

export type WSStatus = 'connecting' | 'open' | 'closed' | 'error'

/**
 * StrictMode-safe WebSocket hook.
 *
 * React 19 StrictMode double-invokes useEffect in dev. The cleanup function
 * closes the first WS before the second is opened — exactly one live connection.
 *
 * Channel naming (backend topology):
 *   order:{orderId} — per-order status updates
 *   kds             — all kitchen orders
 *   logistics       — delivery tracking
 *   control         — admin alerts
 *
 * Auth: pass Bearer token as query param: `${NEXT_PUBLIC_WS_URL}/ws/${channel}?token=${token}`
 * (Eden Treaty WS header support unclear — query param is the safe fallback per RESEARCH.md open question 3)
 */
export function useWebSocket(url: string | null) {
  const wsRef = useRef<WebSocket | null>(null)
  const statusRef = useRef<WSStatus>('closed')

  const connect = useCallback(() => {
    if (!url) return null
    // Guard: don't open a second connection if one is already open
    if (wsRef.current?.readyState === WebSocket.OPEN) return wsRef.current

    const ws = new WebSocket(url)
    wsRef.current = ws
    statusRef.current = 'connecting'

    ws.onopen = () => {
      statusRef.current = 'open'
    }
    ws.onerror = () => {
      statusRef.current = 'error'
    }
    ws.onclose = () => {
      statusRef.current = 'closed'
      wsRef.current = null
    }

    return ws
  }, [url])

  useEffect(() => {
    const ws = connect()
    // Cleanup: React StrictMode calls this before re-running the effect.
    // Result: first WS is closed, second opens → exactly one connection in DevTools.
    return () => {
      ws?.close()
      wsRef.current = null
    }
  }, [connect])

  return { wsRef, statusRef }
}
