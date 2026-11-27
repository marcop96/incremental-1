// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  modules: [
    '@nuxt/eslint',
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    'shadcn-nuxt',
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'en', class: 'dark' },
      title: 'Emberfall — an idle saga',
      meta: [
        {
          name: 'description',
          content: 'Gather, cook, and fight your way through the wilds in Emberfall, a cozy idle RPG.',
        },
        { name: 'theme-color', content: '#0a0d09' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
      ],
    },
  },

  eslint: {
    config: {
      stylistic: true,
    },
  },

  compatibilityDate: '2024-07-03',
})
