<template>
  <div class="register-page">
    <h1>Register</h1>

    <form @submit.prevent="handleSubmit">
      <div class="form-group">
        <label for="name">Name</label>
        <input
          id="name"
          v-model="name"
          type="text"
          name="name"
          required
          placeholder="Your full name"
        >
      </div>

      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          name="email"
          required
          autocomplete="email"
          placeholder="you@example.com"
        >
      </div>

      <div class="form-group">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          name="password"
          required
          autocomplete="new-password"
          placeholder="Min 8 chars, 1 uppercase, 1 number"
        >
      </div>

      <div v-if="validationError || authStore.error" class="error-message" data-testid="error-message">
        {{ validationError || authStore.error }}
      </div>

      <button type="submit" :disabled="authStore.isLoading">
        {{ authStore.isLoading ? 'Registering...' : 'Register' }}
      </button>
    </form>

    <p>
      Already have an account?
      <a href="/auth/login">Login here</a>
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'

definePageMeta({ layout: 'default' })

const router = useRouter()
const authStore = useAuthStore()

const name = ref('')
const email = ref('')
const password = ref('')
const validationError = ref<string | null>(null)

function validatePassword(pwd: string): string | null {
  if (pwd.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(pwd)) return 'Password must contain at least one uppercase letter'
  if (!/[0-9]/.test(pwd)) return 'Password must contain at least one number'
  return null
}

async function handleSubmit(): Promise<void> {
  authStore.clearError()
  validationError.value = null

  const pwdErr = validatePassword(password.value)
  if (pwdErr) {
    validationError.value = pwdErr
    return
  }

  await authStore.register(email.value, password.value, name.value)
  if (!authStore.error) {
    name.value = ''
    email.value = ''
    password.value = ''
    router.push('/ingreso')
  }
}
</script>
