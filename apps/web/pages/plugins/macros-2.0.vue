<script setup lang="ts">
import { pluginIcons } from "~/utils/plugin-pages"

type PluginCard = { slug: string; name: string; version: string; summary: string }

const { data } = await useApi<PluginCard[]>("/api/plugins")
const plugin = computed(() => data.value?.find((item) => item.slug === "macros-2.0"))
const ai = computed(() => data.value?.find((item) => item.slug === "macros-ai"))
usePageSeo({
  title: "Макросы 2.0 — плагин для Р7",
  description: "Редактор макросов внутри Р7. Скрипт на JavaScript пишется в таблице, тексте или презентации и сохраняется в самом файле документа.",
  path: "/plugins/macros-2.0",
})

const version = computed(() => plugin.value?.version || "1.0.9")
const fileName = computed(() => `macros-2.0-${version.value}.plugin`)
const aiFileName = computed(() => ai.value ? `macros-ai-${ai.value.version}.plugin` : "")
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · Р7 ОФИС · ПЛАГИН</p>
        <h1>Макросы 2.0</h1>
        <p class="version"><span>версия</span> <strong>{{ version }}</strong></p>
        <p class="lead">Редактор макросов внутри Р7. Пишете скрипт на JavaScript в таблице, тексте или презентации. Макрос сохраняется в самом файле документа.</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
        <a class="secondary" href="https://github.com/leaalex/r7-office-plugin-macros-2.0">Код на GitHub</a>
      </div>
    </header>

    <section class="editions" aria-label="Сборки">
      <article class="card white edition">
        <img class="mark" :src="pluginIcons['macros-2.0']" alt="Макросы 2.0" width="48" height="48">
        <span>сборка</span>
        <h2>Макросы 2.0</h2>
        <p>Редактор. Код остаётся в документе, ключ не нужен.</p>
        <a class="download" :href="`/api/plugins/macros-2.0/download`" :download="fileName">Скачать</a>
      </article>
      <article v-if="ai" class="card cream edition">
        <img class="mark" :src="pluginIcons['macros-ai']" alt="Макросы AI" width="48" height="48">
        <span>сборка</span>
        <h2>Макросы AI</h2>
        <p>Тот же редактор и чат. Вопрос и код уходят на сервер, нужен ключ из админки.</p>
        <a class="download" :href="`/api/plugins/macros-ai/download`" :download="aiFileName">Скачать с чатом</a>
      </article>
    </section>

    <section class="grid" aria-label="Возможности">
      <article class="card peach size-l">
        <span>01 · окно</span>
        <h2>Окно</h2>
        <p>Основной редактор. Слева список макросов документа, справа код на JavaScript с подсветкой.</p>
        <p>Можно найти макрос по имени, создать новый, отменить правку и вернуть её, отформатировать код и сохранить в файл.</p>
        <p>Кнопка «Выполнить» запускает скрипт в открытой таблице, тексте или презентации.</p>
      </article>
      <article class="card cream size-s">
        <span>02 · панель</span>
        <h2>Панель</h2>
        <p>Тот же список слева в документе. Правка открывается отдельным окном.</p>
      </article>
      <article class="card sage stat size-s">
        <span>редакторы</span>
        <strong>3</strong>
        <p>таблица · текст · презентация</p>
      </article>
      <article class="card ink size-s">
        <span>03 · файл</span>
        <h2>В файле</h2>
        <p>Макрос записывается в документ и не пропадает, когда закрываете окно редактора.</p>
      </article>
      <article class="card coral size-h">
        <span>04 · шаблоны</span>
        <h2>Заготовки</h2>
        <p>Новый макрос можно начать с готового кода для ячеек, абзацев или слайдов. Дополнительные примеры приходят с сервера, если он доступен.</p>
      </article>
      <article class="card gray size-s">
        <span>05 · обмен</span>
        <h2>Файл и пакет</h2>
        <p>Импорт и экспорт одного скрипта .js или целого пакета .r7m.</p>
      </article>
      <article class="card white size-h">
        <span>06 · подпись</span>
        <h2>Подпись</h2>
        <p>Макрос можно подписать. Флажок «Автостарт» запускает его при открытии документа.</p>
      </article>
    </section>

    <section class="card info-plaque">
      <div>
        <span>справка</span>
        <h2>Документация</h2>
        <p>Как открыть редактор, написать скрипт и запустить его. Знак вопроса в окне плагина открывает ту же страницу.</p>
      </div>
      <NuxtLink class="secondary" to="/help/macros">Документация</NuxtLink>
    </section>

    <section class="card install">
      <span>установка</span>
      <h2>Как поставить</h2>
      <ol class="steps">
        <li><span>Скачайте {{ fileName }}<template v-if="ai"> или {{ aiFileName }}</template>.</span></li>
        <li><span>В Р7 откройте вкладку «Плагины» и нажмите «Настройки». Откроется менеджер плагинов.</span></li>
        <li><span>Установите плагин вручную из скачанного файла. Либо поставьте его из плагина «Каталог», если он уже есть.</span></li>
        <li><span>Закройте Р7 полностью и откройте снова. Иначе подтянется старая копия.</span></li>
      </ol>
    </section>

    <section class="card howto">
      <span>как открыть</span>
      <h2>Вкладка «Плагины»</h2>
      <p>В документе откройте вкладку «Плагины» и нажмите «Макросы 2.0». Рядом есть «Панель» — список макросов слева. Сборка с чатом называется «Макросы AI».</p>
    </section>

    <SiteFooter />
  </main>
</template>
