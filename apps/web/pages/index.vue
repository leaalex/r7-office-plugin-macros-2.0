<script setup lang="ts">
import { homeCards, pluginIcons } from "~/utils/plugin-pages"

type PluginCard = { slug: string; name: string; version: string; summary: string }

const { data } = await useApi<PluginCard[]>("/api/plugins")
usePageSeo({
  title: "Плагины для Р7",
  description: "Редактор макросов, функции таблицы и установка пакетов для Р7-Офис. У каждого плагина своя страница и свой файл.",
})

const products = computed(() => {
  const list = (data.value || []).filter((item) => item.slug !== "macros-ai")
  return list.sort((a, b) => {
    if (a.slug === "macros-2.0")
      return -1
    if (b.slug === "macros-2.0")
      return 1
    return a.name.localeCompare(b.name, "ru")
  })
})
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker">Р7 ОФИС</p>
        <h1>Плагины</h1>
        <p class="lead">Редактор макросов, функции таблицы и установка пакетов. У каждого плагина своя страница и свой файл.</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
        <a class="secondary" href="https://github.com/leaalex/r7-office-plugin-macros-2.0">Код на GitHub</a>
      </div>
    </header>

    <div v-if="!products.length" class="card white">
      <p>Плагинов пока нет.</p>
    </div>
    <section v-else class="plugin-pick" aria-label="Плагины">
      <NuxtLink v-for="item in products" :key="item.slug" class="card" :class="homeCards[item.slug] || 'white'" :to="`/plugins/${item.slug}`">
        <img v-if="pluginIcons[item.slug]" class="mark" :src="pluginIcons[item.slug]" :alt="item.name" width="48" height="48">
        <span>версия {{ item.version }}</span>
        <h2>{{ item.name }}</h2>
        <p>{{ item.summary }}</p>
      </NuxtLink>
    </section>

    <SiteFooter />
  </main>
</template>
