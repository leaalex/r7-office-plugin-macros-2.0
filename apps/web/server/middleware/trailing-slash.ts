export default defineEventHandler((event) => {
  if (event.method !== "GET" && event.method !== "HEAD")
    return

  const accept = getRequestHeader(event, "accept") || ""
  if (!accept.includes("text/html"))
    return

  const url = getRequestURL(event)
  const path = url.pathname
  if (path.length <= 1 || !path.endsWith("/"))
    return
  if (path.startsWith("/_nuxt/") || path.startsWith("/__sitemap__"))
    return

  return sendRedirect(event, path.replace(/\/+$/, "") + url.search, 301)
})
