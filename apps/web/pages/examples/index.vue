<script setup lang="ts">
type ExampleItem = {
  id: number
  slug: string
  editor: string
  title: string
  summary: string
  scope: "offline" | "online"
}

const filters = [
  { id: "all", label: "Все" },
  { id: "cell", label: "Таблица" },
  { id: "word", label: "Текст" },
  { id: "slide", label: "Презентация" },
  { id: "common", label: "Общее" },
]

const editorLabel: Record<string, string> = {
  cell: "Таблица",
  word: "Текст",
  slide: "Презентация",
  common: "Общее",
}

usePageSeo({
  title: "Примеры макросов для Р7",
  description: "Макросы из комплекта плагина и дополнительные, добавленные на сервере. Код открывается с подсветкой и подсказками API Р7.",
  path: "/examples",
})

const current = ref("all")
const { data } = await useApi<ExampleItem[]>("/api/examples")
const items = computed(() => {
  const list = data.value || []
  if (current.value === "all")
    return list
  return list.filter((item) => item.editor === current.value)
})
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · Каталог</p>
        <h1>Примеры</h1>
        <p class="lead">Макросы из комплекта плагина и дополнительные, добавленные на сервере. Код открывается с подсветкой и подсказками API Р7.</p>
      </div>
    </header>

    <div class="filters">
      <button
        v-for="filter in filters"
        :key="filter.id"
        type="button"
        :class="{ active: current === filter.id }"
        @click="current = filter.id"
      >
        {{ filter.label }}
      </button>
    </div>

    <div v-if="!items.length" class="card white">
      <p>В этом разделе пока пусто.</p>
    </div>
    <section v-else class="editions" aria-label="Примеры">
      <NuxtLink v-for="item in items" :key="item.id" class="card edition" :class="item.scope === 'online' ? 'cream' : 'white'" :to="`/examples/${item.editor}/${item.slug}`">
        <span>{{ editorLabel[item.editor] || item.editor }} · {{ item.scope === "online" ? "на сервере" : "в плагине" }}</span>
        <h2>{{ item.title }}</h2>
        <p>{{ item.summary }}</p>
      </NuxtLink>
    </section>

    <SiteFooter />
  </main>
</template>
