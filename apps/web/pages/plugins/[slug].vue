<script setup lang="ts">
import { pluginBlurb, pluginFeatures, pluginHowto, pluginIcons } from "~/utils/plugin-pages"

type PluginCard = { slug: string; name: string; version: string; summary: string }

const route = useRoute()
const slug = computed(() => String(route.params.slug || ""))

if (slug.value === "macros-ai")
  await navigateTo("/plugins/macros-2.0", { redirectCode: 301 })

const { data } = await useApi<PluginCard[]>("/api/plugins")
const plugin = computed(() => data.value?.find((item) => item.slug === slug.value))

if (slug.value !== "macros-ai" && !plugin.value)
  throw createError({ statusCode: 404, statusMessage: "Плагин не найден" })

usePageSeo({
  title: () => plugin.value ? `${plugin.value.name} — плагин для Р7` : "Плагин для Р7",
  description: () => plugin.value?.summary || "Плагин для Р7-Офис.",
  path: () => `/plugins/${slug.value}`,
})

const features = computed(() => pluginFeatures[slug.value] || [])
const howto = computed(() => pluginHowto[slug.value] || "")
const fileName = computed(() => plugin.value ? `${plugin.value.slug}-${plugin.value.version}.plugin` : "")
</script>

<template>
  <main v-if="plugin" class="board">
    <header class="top">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · Р7 ОФИС · ПЛАГИН</p>
        <h1>{{ plugin.name }}</h1>
        <p class="version"><span>версия</span> <strong>{{ plugin.version }}</strong></p>
        <p class="lead">{{ plugin.summary }}</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
        <a class="secondary" href="https://github.com/leaalex/r7-office-plugin-macros-2.0">Код на GitHub</a>
      </div>
    </header>

    <section class="editions" aria-label="Сборка">
      <article class="card white edition">
        <img v-if="pluginIcons[slug]" class="mark" :src="pluginIcons[slug]" :alt="plugin.name" width="48" height="48">
        <span>сборка</span>
        <h2>{{ plugin.name }}</h2>
        <p>{{ pluginBlurb[slug] || plugin.summary }}</p>
        <a class="download" :href="`/api/plugins/${plugin.slug}/download`" :download="fileName">Скачать</a>
      </article>
    </section>

    <section v-if="features.length" class="grid" aria-label="Возможности">
      <article v-for="card in features" :key="card.kicker" class="card" :class="[card.tone, card.size, { stat: card.stat }]">
        <span>{{ card.kicker }}</span>
        <strong v-if="card.stat">{{ card.stat }}</strong>
        <h2 v-if="card.title">{{ card.title }}</h2>
        <p v-for="line in card.text" :key="line">{{ line }}</p>
      </article>
    </section>

    <section class="card install">
      <span>установка</span>
      <h2>Как поставить</h2>
      <ol class="steps">
        <li><span>Скачайте {{ fileName }}.</span></li>
        <li><span>В Р7 откройте вкладку «Плагины» и нажмите «Настройки». Откроется менеджер плагинов.</span></li>
        <li><span>Установите плагин вручную из скачанного файла. Либо поставьте его из плагина «Каталог», если он уже есть.</span></li>
        <li><span>Закройте Р7 полностью и откройте снова. Иначе подтянется старая копия.</span></li>
      </ol>
    </section>

    <section v-if="howto" class="card howto">
      <span>как открыть</span>
      <h2>Вкладка «Плагины»</h2>
      <p>{{ howto }}</p>
    </section>

    <SiteFooter />
  </main>
</template>
