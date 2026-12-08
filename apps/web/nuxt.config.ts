const apiProxy = process.env.MACROS_API_PROXY || "http://127.0.0.1:8080"

export default defineNuxtConfig({
  compatibilityDate: "2026-12-08",
  css: ["~/assets/styles.css"],
  runtimeConfig: {
    apiInternal: apiProxy,
  },
  routeRules: process.env.NODE_ENV === "production"
    ? {}
    : { "/api/**": { proxy: `${apiProxy}/api/**` } },
  app: {
    head: {
      htmlAttrs: { lang: "ru" },
      title: "Макросы 2.0 — плагин для Р7",
      link: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Manrope:wght@600;700;800&family=Onest:wght@700&display=swap",
        },
      ],
    },
  },
  vite: {
    optimizeDeps: {
      include: ["monaco-editor"],
    },
  },
})
