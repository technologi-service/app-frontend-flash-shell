import { describe, it, expect, beforeEach } from 'vitest'
import { useCartStore } from '@/stores/cart'
import { useSessionStore } from '@/stores/session'

describe('useCartStore', () => {
  beforeEach(() => useCartStore.getState().clear())

  it('adds a new item with qty 1', () => {
    useCartStore.getState().add({ id: 'a', name: 'Pizza', price: 10 })
    expect(useCartStore.getState().items).toHaveLength(1)
    expect(useCartStore.getState().items[0].qty).toBe(1)
  })

  it('increments qty when adding the same item twice', () => {
    useCartStore.getState().add({ id: 'a', name: 'Pizza', price: 10 })
    useCartStore.getState().add({ id: 'a', name: 'Pizza', price: 10 })
    expect(useCartStore.getState().items).toHaveLength(1)
    expect(useCartStore.getState().items[0].qty).toBe(2)
  })

  it('removes an item by id', () => {
    useCartStore.getState().add({ id: 'a', name: 'Pizza', price: 10 })
    useCartStore.getState().remove('a')
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('clears all items', () => {
    useCartStore.getState().add({ id: 'a', name: 'Pizza', price: 10 })
    useCartStore.getState().clear()
    expect(useCartStore.getState().items).toHaveLength(0)
  })
})

describe('useSessionStore', () => {
  beforeEach(() => useSessionStore.getState().clearUser())

  it('sets user with role', () => {
    useSessionStore.getState().setUser({ id: '1', role: 'chef', name: 'Ana' })
    expect(useSessionStore.getState().user?.role).toBe('chef')
  })

  it('clears user', () => {
    useSessionStore.getState().setUser({ id: '1', role: 'chef', name: 'Ana' })
    useSessionStore.getState().clearUser()
    expect(useSessionStore.getState().user).toBeNull()
  })
})
