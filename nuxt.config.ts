import { resolve } from 'path'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // Nuxt 4 location for future
  // future: {
  //   compatibilityVersion: 4,
  // },

  srcDir: '.',
  dir: {
    pages: 'pages',
  },

  modules: ['@nuxt/eslint', '@pinia/nuxt'],

  typescript: {
    strict: true,
    typeCheck: false, // disable for smoother dev experience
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

  nitro: {
    prerender: {
      crawlLinks: false,
      routes: ['/sitemap.xml', '/robots.txt'],
    },
  },
})
