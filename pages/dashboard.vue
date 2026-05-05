<template>
  <div class="dashboard-page">
    <h1>Dashboard — Órdenes de Servicio</h1>

    <div v-if="isLoading" class="loading-state">
      <p>Loading...</p>
    </div>

    <div v-else-if="fetchError" class="error-state">
      <p class="error-message">Error loading dashboard: {{ fetchError }}</p>
    </div>

    <div v-else-if="orders.length === 0" class="empty-state">
      <p>No service orders yet</p>
    </div>

    <div v-else class="orders-table">
      <table>
        <thead>
          <tr>
            <th>Call ID</th>
            <th>Form</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders" :key="`${order.callId}-${order.form}`">
            <td>{{ order.callId }}</td>
            <td>{{ order.form }}</td>
            <td>{{ order.status }}</td>
            <td>{{ order.completedForms }} of 4</td>
            <td>{{ formatDate(order.updatedAt) }}</td>
            <td class="actions">
              <button
                v-if="order.status === 'submitted' && order.nextForm"
                data-testid="btn-resume"
                @click="resume(order)"
              >
                Resume
              </button>
              <button
                v-if="order.status === 'draft'"
                data-testid="btn-resume"
                @click="resume(order)"
              >
                Resume
              </button>
              <a
                v-if="order.pdfUrl"
                :href="order.pdfUrl"
                target="_blank"
                data-testid="btn-pdf"
              >
                View PDF
              </a>
              <button
                v-if="order.status === 'failed'"
                data-testid="btn-retry"
                @click="retry(order)"
              >
                Retry
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

interface DashboardItem {
  callId: string
  form: string
  status: 'draft' | 'submitted' | 'failed'
  updatedAt: string
  pdfUrl?: string | null
  nextForm?: string | null
  completedForms: number
}

const router = useRouter()

const orders = ref<DashboardItem[]>([])
const isLoading = ref(true)
const fetchError = ref<string | null>(null)

async function fetchDashboard() {
  try {
    isLoading.value = true
    fetchError.value = null
    const data = await $fetch<{ forms: DashboardItem[] }>('/api/sbo9/dashboard', {
      method: 'GET',
    })
    orders.value = data?.forms ?? []
  } catch (err) {
    fetchError.value = err instanceof Error ? err.message : 'Failed to load'
  } finally {
    isLoading.value = false
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString()
  } catch {
    return iso
  }
}

function resume(order: DashboardItem) {
  const target = order.nextForm ?? order.form
  router.push(`/${target}?callId=${order.callId}`)
}

function retry(order: DashboardItem) {
  router.push(`/${order.form}?callId=${order.callId}&retry=true`)
}

onMounted(fetchDashboard)
</script>
