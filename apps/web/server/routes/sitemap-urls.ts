type PluginCard = { slug: string }
type ExampleItem = { editor: string; slug: string }

export default defineSitemapEventHandler(async () => {
  const config = useRuntimeConfig()
  const base = String(config.apiInternal || "").replace(/\/$/, "")
  if (!base)
    return []

  const [plugins, examples] = await Promise.all([
    $fetch<PluginCard[]>(`${base}/api/plugins`).catch(() => []),
    $fetch<ExampleItem[]>(`${base}/api/examples`).catch(() => []),
  ])

  const urls: { loc: string }[] = []
  for (const item of plugins) {
    if (!item.slug || item.slug === "macros-ai")
      continue
    urls.push({ loc: `/plugins/${item.slug}` })
  }
  for (const item of examples) {
    if (!item.editor || !item.slug)
      continue
    urls.push({ loc: `/examples/${item.editor}/${item.slug}` })
  }
  return urls
})
