<script setup lang="ts">
type ExampleItem = {
  title: string
  summary: string
  editor: string
  code: string
  scope: "offline" | "online"
  slug: string
}

const route = useRoute()
const path = `/api/examples/${route.params.editor}/${route.params.slug}`
const { data, error } = await useApi<ExampleItem>(path)

const editorLabel: Record<string, string> = {
  cell: "Таблица",
  word: "Текст",
  slide: "Презентация",
  common: "Общее",
}
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker">{{ data ? (editorLabel[data.editor] || data.editor) : "Пример" }}</p>
        <h1>{{ data?.title || "Пример не найден" }}</h1>
        <p v-if="data" class="lead">{{ data.summary }}</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/examples">Все примеры</NuxtLink>
        <NuxtLink class="secondary" to="/">Все плагины</NuxtLink>
      </div>
    </header>

    <section v-if="error" class="card white">
      <p>Этот пример не открылся.</p>
    </section>
    <section v-else-if="data" class="card white">
      <span class="badge" :class="data.scope">{{ data.scope === "online" ? "на сервере" : "в плагине" }}</span>
      <ClientOnly>
        <CodeView :model-value="data.code" :editor-name="data.editor" readonly />
      </ClientOnly>
    </section>

    <SiteFooter />
  </main>
</template>
