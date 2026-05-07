import { resolve } from 'path'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  srcDir: '.',
  dir: {
    pages: 'pages',
  },

  build: {
    transpile: ['vuetify'],
  },

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern',
        },
      },
    },
  },

  modules: [
    'vuetify-nuxt-module',
    '@pinia/nuxt',
  ],

  vuetify: {
    moduleOptions: {
      styles: true,
    },
    vuetifyOptions: {
      theme: {
        defaultTheme: 'light',
      },
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  imports: {
    autoImport: true,
  },

  components: {
    dirs: ['~/components'],
  },

  alias: {
    '@': resolve(__dirname, '.'),
    '@components': resolve(__dirname, './components'),
    '@layouts': resolve(__dirname, './layouts'),
    '@pages': resolve(__dirname, './pages'),
    '@server': resolve(__dirname, './server'),
    '@utils': resolve(__dirname, './utils'),
  },
})