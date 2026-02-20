// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,
  modules: ['@tresjs/nuxt','@nuxt/ui'],
  css: ['~/assets/css/app.css'],
  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap' }
      ]
    }
  },
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
  },
  routeRules: {
    '/': { ssr: false, prerender: false }
  }
})
