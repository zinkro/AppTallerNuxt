<template>
  <v-app>
    <v-main>
      <v-container class="fill-height" fluid>
        <v-row justify="center" align="center">
          <v-col cols="12" sm="8" md="4">
            <v-card class="elevation-12">
              <v-toolbar color="primary" dark flat>
                <v-toolbar-title>AppTaller - Login</v-toolbar-title>
              </v-toolbar>

              <v-card-text>
                <v-form ref="form" @submit.prevent="handleSubmit">
                  <v-text-field
                    v-model="email"
                    label="Email"
                    type="email"
                    prepend-icon="mdi-email"
                    required
                    autocomplete="email"
                    placeholder="you@example.com"
                    :rules="[rules.required, rules.email]"
                  />

                  <v-text-field
                    v-model="password"
                    label="Password"
                    :type="showPassword ? 'text' : 'password'"
                    prepend-icon="mdi-lock"
                    :append-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
                    required
                    autocomplete="current-password"
                    placeholder="••••••••"
                    :rules="[rules.required]"
                    @click:append="showPassword = !showPassword"
                  />

                  <v-alert
                    v-if="authStore.error"
                    type="error"
                    class="mt-2"
                    data-testid="error-message"
                  >
                    {{ authStore.error }}
                  </v-alert>

                  <v-btn
                    type="submit"
                    color="primary"
                    block
                    class="mt-4"
                    :loading="authStore.isLoading"
                  >
                    Login
                  </v-btn>
                </v-form>
              </v-card-text>

              <v-card-actions>
                <span>No account?</span>
                <v-btn variant="text" color="primary" to="/auth/register">
                  Register here
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/composables/useAuthStore'

definePageMeta({
  layout: false, // Use Vuetify layout instead
})

const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)

const rules = {
  required: (v: string) => !!v || 'Field required',
  email: (v: string) => /.+@.+\..+/.test(v) || 'Email must be valid',
}

async function handleSubmit(): Promise<void> {
  if (!email.value || !password.value) return
  
  authStore.clearError()
  await authStore.login(email.value, password.value)
  
  if (!authStore.error) {
    email.value = ''
    password.value = ''
    navigateTo('/ingreso')
  }
}
</script>