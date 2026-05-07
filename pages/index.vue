<script setup lang="ts">
// Redirect to login
await navigateTo('/auth/login')
</script>

<template>
  <v-app>
    <v-main>
      <v-container class="fill-height">
        <v-row justify="center" align="center">
          <v-progress-circular indeterminate color="primary" />
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>