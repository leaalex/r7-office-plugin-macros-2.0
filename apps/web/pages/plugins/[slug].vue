<script setup lang="ts">
import { pluginIcons, pluginNotes } from "~/utils/plugin-pages"

type PluginCard = { slug: string; name: string; version: string; summary: string }

const route = useRoute()
const slug = computed(() => String(route.params.slug || ""))

if (slug.value === "macros-ai")
  await navigateTo("/plugins/macros-2.0", { redirectCode: 301 })

const { data } = await useApi<PluginCard[]>("/api/plugins")
const plugin = computed(() => data.value?.find((item) => item.slug === slug.value))

if (slug.value !== "macros-ai" && !plugin.value)
  throw createError({ statusCode: 404, statusMessage: "Плагин не найден" })

useHead({ title: () => plugin.value ? `${plugin.value.name} — плагин для Р7` : "Плагин для Р7" })

const notes = computed(() => pluginNotes[slug.value] || [])
const fileName = computed(() => plugin.value ? `${plugin.value.slug}-${plugin.value.version}.plugin` : "")
</script>

<template>
  <main v-if="plugin" class="board wide">
    <header class="top">
      <div class="title-with-mark">
        <img v-if="pluginIcons[slug]" class="mark lg" :src="pluginIcons[slug]" :alt="plugin.name" width="72" height="72">
        <div>
        <p class="kicker">Р7 ОФИС · ПЛАГИН</p>
        <h1>{{ plugin.name }}</h1>
        <p class="version"><span>версия</span> <strong>{{ plugin.version }}</strong></p>
        <p class="lead">{{ plugin.summary }}</p>
        </div>
      </div>
      <div class="actions">
        <a class="download" :href="`/api/plugins/${plugin.slug}/download`" :download="fileName">Скачать</a>
        <NuxtLink class="secondary" to="/">Все плагины</NuxtLink>
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
      </div>
    </header>

    <section v-if="notes.length" class="card white">
      <span>что умеет</span>
      <p v-for="note in notes" :key="note">{{ note }}</p>
    </section>

    <section class="card install">
      <span>установка</span>
      <h2>Как поставить</h2>
      <ol class="steps">
        <li><span>Скачайте файл {{ fileName }}.</span></li>
        <li><span>В Р7 откройте вкладку «Плагины» и нажмите «Настройки».</span></li>
        <li><span>Установите плагин вручную из скачанного файла.</span></li>
        <li><span>Закройте Р7 полностью и откройте снова.</span></li>
      </ol>
    </section>

    <SiteFooter />
  </main>
</template>
