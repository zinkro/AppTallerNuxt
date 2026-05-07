/**
 * Auth Store (Pinia) — login/logout/refresh lifecycle
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, Role } from '@/server/utils/auth/types'

interface TokenState {
  accessToken: string
  refreshToken?: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const tokens = ref<TokenState>({ accessToken: '', refreshToken: undefined })
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  let refreshTimer: ReturnType<typeof setTimeout> | null = null

  // Computed
  const isAuthenticated = computed(() => user.value !== null && tokens.value.accessToken !== '')
  const currentRole = computed<Role | null>(() => user.value?.role ?? null)
  const isAdmin = computed(() => currentRole.value === 'admin')
  const isSupervisor = computed(() => currentRole.value === 'supervisor')
  const isTechnician = computed(() => currentRole.value === 'technician')

  function stopRefreshTimer() {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer)
      refreshTimer = null
    }
  }

  function startRefreshTimer(exp?: number) {
    stopRefreshTimer()
    // Schedule refresh 1 minute before token expiry
    // If exp not provided, use ACCESS_TTL - 60s = 240s
    const nowSec = Math.floor(Date.now() / 1000)
    const expSec = exp ?? nowSec + 300
    const delayMs = Math.max((expSec - nowSec - 60) * 1000, 0)

    refreshTimer = setTimeout(async () => {
      await refresh()
    }, delayMs)
  }

  async function login(email: string, password: string): Promise<void> {
    isLoading.value = true
    error.value = null
    try {
      const res = await $fetch<{ user: User; accessToken: string; refreshToken?: string; exp?: number }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      user.value = res.user
      tokens.value = { accessToken: res.accessToken, refreshToken: res.refreshToken }
      startRefreshTimer(res.exp)
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Login failed'
    } finally {
      isLoading.value = false
    }
  }

  async function register(emailAddr: string, password: string, name: string): Promise<void> {
    isLoading.value = true
    error.value = null
    try {
      const res = await $fetch<{ user: User; accessToken: string; refreshToken?: string; exp?: number }>('/api/auth/register', {
        method: 'POST',
        body: { email: emailAddr, password, name },
      })
      user.value = res.user
      tokens.value = { accessToken: res.accessToken, refreshToken: res.refreshToken }
      startRefreshTimer(res.exp)
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Register failed'
    } finally {
      isLoading.value = false
    }
  }

  async function refresh(): Promise<void> {
    try {
      const res = await $fetch<{ accessToken: string; exp?: number }>('/api/auth/refresh', {
        method: 'POST',
        body: {},
      })
      tokens.value = { ...tokens.value, accessToken: res.accessToken }
      startRefreshTimer(res.exp)
    } catch {
      // Silent logout on refresh failure
      await logout()
    }
  }

  async function logout(): Promise<void> {
    stopRefreshTimer()
    try {
      await $fetch('/api/auth/logout', { method: 'POST', body: {} })
    } catch {
      // ignore
    }
    user.value = null
    tokens.value = { accessToken: '', refreshToken: undefined }
    error.value = null
  }

  function clearError(): void {
    error.value = null
  }

  // Set a dev user for testing without auth
  function setDevUser(devUser: User): void {
    user.value = devUser
    tokens.value = { accessToken: 'dev-token', refreshToken: 'dev-refresh' }
  }

  return {
    user,
    tokens,
    isLoading,
    error,
    isAuthenticated,
    currentRole,
    isAdmin,
    isSupervisor,
    isTechnician,
    login,
    register,
    refresh,
    logout,
    clearError,
    setDevUser,
  }
})
