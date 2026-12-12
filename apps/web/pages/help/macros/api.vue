<script setup lang="ts">
type ApiParam = { name: string; type: string; text: string; optional: boolean }
type ApiMethod = {
  class: string
  name: string
  summary: string
  params: ApiParam[] | null
  returns: string
  returnsText: string
  signature: string
}
type ApiClass = { name: string; summary: string; methods: ApiMethod[] | null }

const editors = [
  { id: "cell", label: "Таблица" },
  { id: "word", label: "Текст" },
  { id: "slide", label: "Презентация" },
]

const editor = ref("cell")
const query = ref("")
const picked = ref("")
const config = useRuntimeConfig()
const path = computed(() => `/api/r7/${editor.value}/reference`)
const { data, pending } = await useFetch<ApiClass[]>(path, {
  baseURL: import.meta.server ? config.apiInternal : "",
})

const classes = computed(() => data.value || [])
watch(classes, (list) => {
  if (!list.some((item) => item.name === picked.value))
    picked.value = list[0]?.name || ""
}, { immediate: true })

const visibleClasses = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle)
    return classes.value
  return classes.value.filter((item) =>
    item.name.toLowerCase().includes(needle)
    || (item.methods || []).some((method) =>
      method.name.toLowerCase().includes(needle)
      || method.summary.toLowerCase().includes(needle)
      || method.signature.toLowerCase().includes(needle)))
})

const current = computed(() => visibleClasses.value.find((item) => item.name === picked.value) || visibleClasses.value[0])

const methods = computed(() => {
  const list = current.value?.methods || []
  const needle = query.value.trim().toLowerCase()
  if (!needle)
    return list
  return list.filter((method) =>
    method.name.toLowerCase().includes(needle)
    || method.summary.toLowerCase().includes(needle)
    || method.signature.toLowerCase().includes(needle))
})

usePageSeo({
  title: "Справочник Api — макросы для Р7",
  description: "Методы Api для макросов Р7: что делает метод, какие аргументы принимает и что возвращает. Отдельно для таблицы, текста и презентации.",
  path: "/help/macros/api",
})
</script>

<template>
  <main class="board wide">
    <header class="top">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · <NuxtLink to="/help/macros">Документация</NuxtLink> · СПРАВОЧНИК</p>
        <h1>Методы Api</h1>
        <p class="lead">Текст взят из api.js и разложен по полям: что делает метод, аргументы и возвращаемое значение. Выберите редактор, затем класс слева.</p>
      </div>
    </header>

    <div class="filters">
      <button
        v-for="item in editors"
        :key="item.id"
        type="button"
        :class="{ active: editor === item.id }"
        @click="editor = item.id"
      >
        {{ item.label }}
      </button>
    </div>
    <input v-model="query" class="ref-search" type="search" placeholder="Найти метод или класс">

    <p v-if="pending" class="lead">Собираю справочник…</p>
    <p v-else-if="!classes.length" class="lead">Справочник не открылся. Проверьте, что API запущено.</p>
    <div v-else class="ref-layout">
      <nav class="ref-classes" aria-label="Классы">
        <button
          v-for="item in visibleClasses"
          :key="item.name"
          type="button"
          :class="{ on: current && item.name === current.name }"
          @click="picked = item.name"
        >
          {{ item.name }}
          <em>{{ item.methods?.length || 0 }}</em>
        </button>
      </nav>
      <section v-if="current" class="card white ref-body">
        <span>класс</span>
        <h2>{{ current.name }}</h2>
        <p v-if="current.summary">{{ current.summary }}</p>
        <p v-if="!methods.length" class="lead">Ничего не нашлось.</p>
        <article v-for="method in methods" :key="method.signature" class="method">
          <h3>{{ method.name }}</h3>
          <code>{{ method.signature }}</code>
          <p v-if="method.summary">{{ method.summary }}</p>
          <ul v-if="method.params?.length">
            <li v-for="param in method.params" :key="param.name">
              <code>{{ param.name }}</code>
              <span>{{ param.type }}<template v-if="param.optional">, необязательный</template></span>
              <p v-if="param.text">{{ param.text }}</p>
            </li>
          </ul>
          <p v-if="method.returns" class="returns">Возвращает <code>{{ method.returns }}</code><template v-if="method.returnsText">. {{ method.returnsText }}</template></p>
        </article>
      </section>
    </div>

    <SiteFooter />
  </main>
</template>
