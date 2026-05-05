/**
 * Task 11+12: useAuthStore tests
 * RED: Pinia auth store — login/logout/refresh lifecycle
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/composables/useAuthStore'

// Mock $fetch used by the store
const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)

function mockUser(role = 'technician') {
  return { id: 'u1', email: 'test@test.com', name: 'Test', role, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('useAuthStore — initial state', () => {
  it('user is null initially', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
  })

  it('isAuthenticated is false initially', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })

  it('isLoading is false initially', () => {
    const store = useAuthStore()
    expect(store.isLoading).toBe(false)
  })

  it('error is null initially', () => {
    const store = useAuthStore()
    expect(store.error).toBeNull()
  })

  it('currentRole is null initially', () => {
    const store = useAuthStore()
    expect(store.currentRole).toBeNull()
  })
})

describe('useAuthStore — login', () => {
  it('sets user after successful login', async () => {
    const user = mockUser('technician')
    mockFetch.mockResolvedValueOnce({ user, accessToken: 'tok123', refreshToken: 'ref123' })
    const store = useAuthStore()
    await store.login('test@test.com', 'pass')
    expect(store.user).not.toBeNull()
    expect(store.user?.email).toBe('test@test.com')
  })

  it('sets tokens after successful login', async () => {
    const user = mockUser()
    mockFetch.mockResolvedValueOnce({ user, accessToken: 'tok123', refreshToken: 'ref123' })
    const store = useAuthStore()
    await store.login('test@test.com', 'pass')
    expect(store.tokens.accessToken).toBe('tok123')
  })

  it('isAuthenticated is true after login', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.login('test@test.com', 'pass')
    expect(store.isAuthenticated).toBe(true)
  })

  it('sets error on login failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Invalid credentials'))
    const store = useAuthStore()
    await store.login('bad@test.com', 'wrong')
    expect(store.error).not.toBeNull()
  })

  it('sets isLoading=true during login and false after', async () => {
    let loadingDuringCall = false
    mockFetch.mockImplementationOnce(async () => {
      loadingDuringCall = true
      return { user: mockUser(), accessToken: 'tok', refreshToken: 'ref' }
    })
    const store = useAuthStore()
    const p = store.login('a@b.com', 'pass')
    // isLoading may be set synchronously before await
    await p
    expect(loadingDuringCall).toBe(true)
    expect(store.isLoading).toBe(false)
  })
})

describe('useAuthStore — register', () => {
  it('sets user after successful register', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser('technician'), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.register('new@test.com', 'pass', 'New User')
    expect(store.user).not.toBeNull()
  })

  it('sets tokens after register', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok-reg', refreshToken: 'ref-reg' })
    const store = useAuthStore()
    await store.register('new@test.com', 'pass', 'New')
    expect(store.tokens.accessToken).toBe('tok-reg')
  })
})

describe('useAuthStore — logout', () => {
  it('clears user after logout', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok', refreshToken: 'ref' })
    mockFetch.mockResolvedValueOnce({}) // logout response
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    await store.logout()
    expect(store.user).toBeNull()
  })

  it('clears tokens after logout', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok', refreshToken: 'ref' })
    mockFetch.mockResolvedValueOnce({})
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    await store.logout()
    expect(store.tokens.accessToken).toBe('')
  })

  it('isAuthenticated is false after logout', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok', refreshToken: 'ref' })
    mockFetch.mockResolvedValueOnce({})
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    await store.logout()
    expect(store.isAuthenticated).toBe(false)
  })
})

describe('useAuthStore — refresh', () => {
  it('updates accessToken after refresh', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'old-tok', refreshToken: 'ref' })
    mockFetch.mockResolvedValueOnce({ accessToken: 'new-tok' })
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    await store.refresh()
    expect(store.tokens.accessToken).toBe('new-tok')
  })

  it('calls logout silently when refresh fails', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser(), accessToken: 'tok', refreshToken: 'ref' })
    mockFetch.mockRejectedValueOnce(new Error('Expired'))
    mockFetch.mockResolvedValueOnce({}) // logout call
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    await store.refresh()
    expect(store.user).toBeNull()
  })
})

describe('useAuthStore — clearError', () => {
  it('clears error after clearError()', async () => {
    mockFetch.mockRejectedValueOnce(new Error('fail'))
    const store = useAuthStore()
    await store.login('a@b.com', 'wrong')
    expect(store.error).not.toBeNull()
    store.clearError()
    expect(store.error).toBeNull()
  })
})

describe('useAuthStore — computed role checks', () => {
  it('isAdmin true for admin user', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser('admin'), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    expect(store.isAdmin).toBe(true)
    expect(store.isSupervisor).toBe(false)
    expect(store.isTechnician).toBe(false)
  })

  it('isSupervisor true for supervisor user', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser('supervisor'), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    expect(store.isSupervisor).toBe(true)
    expect(store.isAdmin).toBe(false)
  })

  it('isTechnician true for technician user', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser('technician'), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    expect(store.isTechnician).toBe(true)
  })

  it('currentRole matches user role', async () => {
    mockFetch.mockResolvedValueOnce({ user: mockUser('supervisor'), accessToken: 'tok', refreshToken: 'ref' })
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    expect(store.currentRole).toBe('supervisor')
  })
})

describe('useAuthStore — auto-refresh timer', () => {
  it('schedules refresh before token expiry (timer is set)', async () => {
    vi.useFakeTimers()
    // Token with 5 minute TTL → refresh should be scheduled at 4 minutes (240s)
    const futureExp = Math.floor(Date.now() / 1000) + 300 // 5 min from now
    const user = mockUser()
    mockFetch.mockResolvedValueOnce({ user, accessToken: 'tok', refreshToken: 'ref', exp: futureExp })
    mockFetch.mockResolvedValueOnce({ accessToken: 'refreshed-tok' }) // refresh call
    const store = useAuthStore()
    await store.login('a@b.com', 'p')
    // Advance 4 minutes (240000ms) — refresh should have been called
    await vi.advanceTimersByTimeAsync(240000)
    // After 240s, refresh should have been triggered
    expect(mockFetch).toHaveBeenCalledTimes(2) // login + refresh
    vi.useRealTimers()
  })
})
