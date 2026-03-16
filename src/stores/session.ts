import { create } from 'zustand'

export interface SessionUser {
  id: string
  role: 'customer' | 'chef' | 'delivery' | 'admin'
  name: string
}

interface SessionState {
  user: SessionUser | null
  setUser: (user: SessionUser) => void
  clearUser: () => void
}

export const useSessionStore = create<SessionState>()((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}))
