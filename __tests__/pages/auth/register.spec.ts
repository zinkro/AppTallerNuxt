/**
 * Task 22: pages/auth/register.vue tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

import RegisterPage from '@/pages/auth/register.vue'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useRoute: () => ({ query: {} }),
}))

vi.stubGlobal('navigateTo', vi.fn())
vi.stubGlobal('definePageMeta', vi.fn())

const mockRegister = vi.fn()
const mockRegError = ref<string | null>(null)
const mockRegLoading = ref(false)
const mockAuthStore = {
  get error() { return mockRegError.value },
  get isLoading() { return mockRegLoading.value },
  register: mockRegister,
  clearError: vi.fn().mockImplementation(() => { mockRegError.value = null }),
}
vi.mock('@/composables/useAuthStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

function mountRegisterPage() {
  return mount(RegisterPage, {
    global: {
      plugins: [createPinia()],
      stubs: { 'router-link': { template: '<a><slot /></a>' } },
    },
  })
}

describe('register.vue — form rendering', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockRegister.mockReset()
    mockRegError.value = null
    mockRegLoading.value = false
  })

  it('renders email input', () => {
    const wrapper = mountRegisterPage()
    expect(wrapper.find('input[type="email"], input[name="email"]').exists()).toBe(true)
  })

  it('renders password input', () => {
    const wrapper = mountRegisterPage()
    expect(wrapper.find('input[type="password"]').exists()).toBe(true)
  })

  it('renders name input', () => {
    const wrapper = mountRegisterPage()
    expect(wrapper.find('input[name="name"], input[placeholder*="ame"]').exists()).toBe(true)
  })

  it('renders register submit button', () => {
    const wrapper = mountRegisterPage()
    const btn = wrapper.find('button[type="submit"]')
    expect(btn.exists()).toBe(true)
    expect(btn.text().toLowerCase()).toContain('register')
  })

  it('renders link to login page', () => {
    const wrapper = mountRegisterPage()
    const links = wrapper.findAll('a')
    const loginLink = links.find(
      (l) => l.text().toLowerCase().includes('login') || l.attributes('href')?.includes('login')
    )
    expect(loginLink).toBeTruthy()
  })
})

describe('register.vue — form submission', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockRegister.mockReset()
    mockRegError.value = null
    mockRegLoading.value = false
  })

  it('calls register with email, password, name on submit', async () => {
    mockRegister.mockResolvedValue(undefined)
    const wrapper = mountRegisterPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('bob@example.com')
    await wrapper.find('input[type="password"]').setValue('Password1!')
    await wrapper.find('input[name="name"], input[placeholder*="ame"]').setValue('Bob')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRegister).toHaveBeenCalledWith('bob@example.com', 'Password1!', 'Bob')
  })

  it('redirects to /ingreso on successful register', async () => {
    mockRegister.mockResolvedValue(undefined)
    mockRegError.value = null
    const wrapper = mountRegisterPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('bob@example.com')
    await wrapper.find('input[type="password"]').setValue('Password1!')
    await wrapper.find('input[name="name"], input[placeholder*="ame"]').setValue('Bob')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 10))
    expect(mockPush).toHaveBeenCalledWith('/ingreso')
  })

  it('shows error when weak password submitted (client validation)', async () => {
    const wrapper = mountRegisterPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('bob@example.com')
    await wrapper.find('input[type="password"]').setValue('weak')
    await wrapper.find('input[name="name"], input[placeholder*="ame"]').setValue('Bob')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const errorEl = wrapper.find('[data-testid="error-message"], .error-message, .error')
    expect(errorEl.exists()).toBe(true)
  })

  it('displays server error message on register failure', async () => {
    mockRegister.mockImplementation(async () => { mockRegError.value = 'Email already registered' })
    const wrapper = mountRegisterPage()
    await wrapper.find('input[type="email"], input[name="email"]').setValue('bob@example.com')
    await wrapper.find('input[type="password"]').setValue('Password1!')
    await wrapper.find('input[name="name"], input[placeholder*="ame"]').setValue('Bob')
    await wrapper.find('form').trigger('submit.prevent')
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const errorEl = wrapper.find('[data-testid="error-message"], .error-message, .error')
    expect(errorEl.exists()).toBe(true)
    expect(errorEl.text()).toContain('Email already registered')
  })
})
