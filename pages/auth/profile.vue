<template>
  <div class="profile-page">
    <h1>Profile</h1>

    <div v-if="authStore.user" class="profile-info">
      <p><strong>Name:</strong> {{ authStore.user.name }}</p>
      <p><strong>Email:</strong> {{ authStore.user.email }}</p>
      <p><strong>Role:</strong> {{ authStore.user.role }}</p>
    </div>

    <div class="profile-actions">
      <div class="edit-name-section">
        <input
          v-model="editName"
          type="text"
          data-testid="edit-name"
          placeholder="New name"
        >
        <button data-testid="btn-save-name" @click="saveName">
          Save Name
        </button>
      </div>

      <div v-if="updateError" class="error-message" data-testid="error-message">
        {{ updateError }}
      </div>
      <div v-if="updateSuccess" class="success-message" data-testid="success-message">
        {{ updateSuccess }}
      </div>

      <button data-testid="btn-logout" @click="handleLogout">
        Logout
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/composables/useAuthStore'
import { useAuthGuard } from '@/composables/useAuthGuard'

definePageMeta({ layout: 'default' })

const router = useRouter()
const authStore = useAuthStore()
const { requireAuth } = useAuthGuard()

const editName = ref('')
const updateError = ref<string | null>(null)
const updateSuccess = ref<string | null>(null)

onMounted(() => {
  requireAuth()
  if (authStore.user) {
    editName.value = authStore.user.name
  }
})

async function saveName(): Promise<void> {
  updateError.value = null
  if (!authStore.user) return
  try {
    await $fetch(`/api/users/${authStore.user.id}`, {
      method: 'PATCH',
      body: { name: editName.value },
    })
    updateSuccess.value = 'Name updated successfully'
  } catch (e) {
    updateError.value = e instanceof Error ? e.message : 'Update failed'
  }
}

async function handleLogout(): Promise<void> {
  await authStore.logout()
  router.push('/auth/login')
}
</script>
