<template>
  <div class="login-page">
    <h1>Login</h1>

    <form @submit.prevent="handleSubmit">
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
          autocomplete="current-password"
          placeholder="••••••••"
        >
      </div>

      <div v-if="authStore.error" class="error-message" data-testid="error-message">
        {{ authStore.error }}
      </div>

      <button type="submit" :disabled="authStore.isLoading">
        {{ authStore.isLoading ? 'Logging in...' : 'Login' }}
      </button>
    </form>

    <p>
      No account?
      <a href="/auth/register">Register here</a>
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

const email = ref('')
const password = ref('')

async function handleSubmit(): Promise<void> {
  authStore.clearError()
  await authStore.login(email.value, password.value)
  if (!authStore.error) {
    email.value = ''
    password.value = ''
    router.push('/ingreso')
  }
}
</script>
