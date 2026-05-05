/**
 * Task 21: pages/auth/login.vue tests
 * Strict TDD
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import { ref } from 'vue'

import LoginPage from '@/pages/auth/login.vue'

// Mock useRouter
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useRoute: () => ({ query: {} }),
}))

// Mock navigateTo
vi.stubGlobal('navigateTo', vi.fn())
vi.stubGlobal('definePageMeta', vi.fn())

// Mock useAuthStore - expose error/isLoading as reactive refs
const mockLogin = vi.fn()
const mockError = ref<string | null>(null)
const mockIsLoading = ref(false)
const mockAuthStore = {
  get error() { return mockError.value },
  get isLoading() { return mockIsLoading.value },
  login: mockLogin,
  clearError: vi.fn().mockImplementation(() => { mockError.value = null }),
}
vi.mock('@/composables/useAuthStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

function mountLoginPage() {
  return mount(LoginPage, {
    global: {
      plugins: [createPinia()],
      stubs: { 'router-link': { template: '<a><slot /></a>' } },
    },
  })
}

describe('login.vue — form rendering', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockLogin.mockReset()
    mockError.value = null
    mockIsLoading.value = false
  })

  it('renders email input', () => {
    const wrapper = mountLoginPage()
    expect(wrapper.find('input[type="email"], input[name="email"]').exists()).toBe(true)
  })

  it('renders password input', () => {
    const wrapper = mountLoginPage()
    expect(wrapper.find('input[type="password"]').exists()).toBe(true)
  })

  it('renders login submit button', () => {
    const wrapper = mountLoginPage()
    const btn = wrapper.find('button[type="submit"]')
    expect(btn.exists()).toBe(true)
    expect(btn.text().toLowerCase()).toContain('login')
  })

  it('renders a link to register page', () => {
    const wrapper = mountLoginPage()
    const links = wrapper.findAll('a')
    const registerLink = links.find(
      (l) => l.text().toLowerCase().includes('register') || l.attributes('href')?.includes('register')
    )
    expect(registerLink).toBeTruthy()
  })
})

describe('login.vue — form submission', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockLogin.mockReset()
    mockError.value = null
    mockIsLoading.value = false
  })

  it('calls login with email and password on submit', async () => {
    mockLogin.mockResolvedValue(undefined)
    const wrapper = mountLoginPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('alice@example.com')
    await wrapper.find('input[type="password"]').setValue('Password1!')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 0))
    expect(mockLogin).toHaveBeenCalledWith('alice@example.com', 'Password1!')
  })

  it('redirects to /ingreso on successful login', async () => {
    mockLogin.mockResolvedValue(undefined)
    mockError.value = null
    const wrapper = mountLoginPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('alice@example.com')
    await wrapper.find('input[type="password"]').setValue('Password1!')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 10))
    expect(mockPush).toHaveBeenCalledWith('/ingreso')
  })

  it('displays error message when store has error after login attempt', async () => {
    mockLogin.mockImplementation(async () => { mockError.value = 'Invalid credentials' })
    const wrapper = mountLoginPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('alice@example.com')
    await wrapper.find('input[type="password"]').setValue('WrongPass1!')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const errorEl = wrapper.find('[data-testid="error-message"], .error-message, .error')
    expect(errorEl.exists()).toBe(true)
    expect(errorEl.text()).toContain('Invalid credentials')
  })
})
