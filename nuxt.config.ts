export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  typescript: { strict: true },
  runtimeConfig: { public: { siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000' } },
  routeRules: { '/': { ssr: true }, '/faq': { ssr: true }, '/help': { ssr: true }, '/articles/**': { ssr: true }, '/desk/**': { ssr: true, headers: { 'cache-control': 'no-store' } } },
  app: { head: { htmlAttrs: { lang: 'ru' } } }
})
