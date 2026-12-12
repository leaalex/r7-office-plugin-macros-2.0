import { siteUrl } from "./site"

const apiProxy = process.env.MACROS_API_PROXY || "http://127.0.0.1:8080"

export default defineNuxtConfig({
  compatibilityDate: "2026-12-08",
  css: ["~/assets/styles.css"],
  modules: ["@nuxtjs/sitemap"],
  site: {
    url: siteUrl,
    name: "Плагины для Р7",
  },
  sitemap: {
    sources: ["/sitemap-urls"],
    exclude: ["/admin", "/admin/**", "/plugins/macros-ai"],
  },
  runtimeConfig: {
    apiInternal: apiProxy,
    public: {
      siteUrl,
    },
  },
  routeRules: process.env.NODE_ENV === "production"
    ? {}
    : { "/api/**": { proxy: `${apiProxy}/api/**` } },
  app: {
    head: {
      htmlAttrs: { lang: "ru" },
      meta: [
        { name: "yandex-verification", content: "e16e8414fd0657f1" },
        { name: "google-site-verification", content: "bPG07LKJs-VWC-Txy2LcCyjgJS_9dGt-_z3sceL5zow" },
      ],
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
