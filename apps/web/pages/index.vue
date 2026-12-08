<script setup lang="ts">
type PluginCard = { slug: string; name: string; version: string; summary: string }

const { data } = await useApi<PluginCard[]>("/api/plugins")
const plugin = computed(() => data.value?.find((item) => item.slug === "macros-2.0") || data.value?.[0])
const ai = computed(() => data.value?.find((item) => item.slug === "macros-ai"))
const version = computed(() => plugin.value?.version || "1.0.8")
const fileName = computed(() => `macros-2.0-${version.value}.plugin`)
const aiFileName = computed(() => ai.value ? `macros-ai-${ai.value.version}.plugin` : "")
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker">Р7 ОФИС · ПЛАГИН</p>
        <h1>Макросы 2.0</h1>
        <p class="version"><span>версия</span> <strong>{{ version }}</strong></p>
        <p class="lead">Редактор макросов внутри Р7. Пишете скрипт на JavaScript в таблице, тексте или презентации. Макрос сохраняется в самом файле документа. Бесплатно, без ключа.</p>
        <p v-if="ai" class="lead">Сборка «Макросы AI» отправляет код макроса и вопрос в Yandex Cloud.</p>
      </div>
      <div class="actions">
        <a class="download" :href="`/api/plugins/macros-2.0/download`" :download="fileName">Скачать плагин</a>
        <a v-if="ai" class="secondary" :href="`/api/plugins/macros-ai/download`" :download="aiFileName">Скачать с чатом</a>
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
        <a class="secondary" href="https://github.com/leaalex/r7-office-plugin-macros-2.0">Код на GitHub</a>
      </div>
    </header>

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

    <section class="card install">
      <span>установка</span>
      <h2>Как поставить</h2>
      <ol class="steps">
        <li><span>Нажмите «Скачать плагин» и сохраните файл {{ fileName }}.</span></li>
        <li><span>В Р7 откройте вкладку «Плагины» и нажмите «Настройки». Откроется менеджер плагинов.</span></li>
        <li><span>Установите плагин вручную из скачанного файла.</span></li>
        <li><span>Закройте Р7 полностью и откройте снова. Иначе подтянется старая копия.</span></li>
      </ol>
    </section>

    <section class="card howto">
      <span>как открыть</span>
      <h2>Вкладка «Плагины»</h2>
      <p>В документе откройте вкладку «Плагины» и нажмите «Макросы 2.0». Рядом есть «Панель» — список макросов слева.</p>
    </section>

    <footer class="site-footer">
      <span>Версия {{ version }}</span>
      <span>Бесплатно · открытый код</span>
      <NuxtLink to="/examples">Примеры</NuxtLink>
      <NuxtLink to="/admin">Админка</NuxtLink>
      <a href="https://github.com/leaalex/r7-office-plugin-macros-2.0">github.com/leaalex/r7-office-plugin-macros-2.0</a>
    </footer>
  </main>
</template>
