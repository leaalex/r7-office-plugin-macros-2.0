import { siteUrl } from "~/site"

type Maybe<T> = T | (() => T)

function read<T>(value: Maybe<T>): T {
  return typeof value === "function" ? (value as () => T)() : value
}

function canonicalPath(value: string) {
  const path = value.split("?")[0].split("#")[0]
  if (!path || path === "/")
    return "/"
  const absolute = path.startsWith("/") ? path : `/${path}`
  return absolute.replace(/\/+$/, "") || "/"
}

export function usePageSeo(input: {
  title: Maybe<string>
  description: Maybe<string>
  path?: Maybe<string>
  noindex?: Maybe<boolean>
}) {
  const route = useRoute()
  const site = useSiteConfig()
  const origin = computed(() => String(site.url || siteUrl).replace(/\/$/, ""))
  const path = computed(() => canonicalPath(input.path ? read(input.path) : route.path))
  const title = computed(() => read(input.title))
  const description = computed(() => read(input.description))
  const url = computed(() => origin.value + path.value)
  const image = computed(() => `${origin.value}/og.png`)
  const robots = computed(() => read(input.noindex ?? false) ? "noindex, nofollow" : "index, follow")

  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: "website",
    ogUrl: url,
    ogImage: image,
    ogLocale: "ru_RU",
    ogSiteName: "Плагины для Р7",
    twitterCard: "summary_large_image",
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: image,
    robots,
  })
  useHead({
    link: computed(() => [{ rel: "canonical", href: url.value }]),
  })
}
