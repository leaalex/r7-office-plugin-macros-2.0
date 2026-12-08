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
  <main class="board wide">
    <header class="top">
      <div>
        <p class="kicker">Каталог</p>
        <h1>Примеры</h1>
        <p class="lead">Макросы из комплекта плагина и дополнительные, добавленные на сервере. Код открывается с подсветкой и подсказками API Р7.</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/">На главную</NuxtLink>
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
    <div v-else class="example-list">
      <NuxtLink v-for="item in items" :key="item.id" :to="`/examples/${item.editor}/${item.slug}`">
        <div>
          <strong>{{ item.title }}</strong>
          <p>{{ editorLabel[item.editor] || item.editor }} · {{ item.summary }}</p>
        </div>
        <span class="badge" :class="item.scope">{{ item.scope === "online" ? "на сервере" : "в плагине" }}</span>
      </NuxtLink>
    </div>
  </main>
</template>
