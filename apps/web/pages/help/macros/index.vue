<script setup lang="ts">
useHead({ title: "Документация макросов — плагин для Р7" })
</script>

<template>
  <main class="board">
    <header class="top">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · Р7 ОФИС · ДОКУМЕНТАЦИЯ</p>
        <h1>Макросы</h1>
        <p class="lead">Как открыть редактор, написать скрипт и запустить его в таблице, тексте или презентации. Эту страницу открывает знак вопроса в окне плагина.</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/plugins/macros-2.0">О плагине</NuxtLink>
        <NuxtLink class="secondary" to="/examples">Примеры</NuxtLink>
      </div>
    </header>

    <section class="card info-plaque">
      <div>
        <span>справочник</span>
        <h2>Методы Api</h2>
        <p>Описание взято из api.js: что делает метод, какие аргументы принимает и что возвращает. Отдельно для таблицы, текста и презентации.</p>
      </div>
      <NuxtLink class="secondary" to="/help/macros/api">Открыть справочник</NuxtLink>
    </section>

    <section class="grid" aria-label="Документация">
      <article class="card peach size-l">
        <span>01 · окно</span>
        <h2>Редактор</h2>
        <p>Откройте вкладку «Плагины» и нажмите «Макросы 2.0». Слева список макросов этого документа, справа код на JavaScript.</p>
        <p>Макрос можно найти по имени, создать, отменить правку и вернуть её, отформатировать код и сохранить.</p>
        <p>Кнопка «Выполнить» запускает скрипт в открытой таблице, тексте или презентации.</p>
      </article>
      <article class="card cream size-s">
        <span>02 · панель</span>
        <h2>Панель</h2>
        <p>Рядом с кнопкой окна есть «Панель»: тот же список слева в документе. Правка открывается отдельным окном.</p>
      </article>
      <article class="card sage stat size-s">
        <span>редакторы</span>
        <strong>3</strong>
        <p>таблица · текст · презентация</p>
      </article>
      <article class="card ink size-s">
        <span>03 · файл</span>
        <h2>В документе</h2>
        <p>Макрос записывается в сам файл и остаётся в нём после закрытия редактора.</p>
      </article>
      <article class="card coral size-h">
        <span>04 · код</span>
        <h2>JavaScript</h2>
        <p>Скрипт работает с документом через объект Api. Для ячеек, абзацев и слайдов методы разные. Готовые куски лежат в примерах.</p>
      </article>
      <article class="card gray size-s">
        <span>05 · обмен</span>
        <h2>Файл и пакет</h2>
        <p>Один скрипт можно выгрузить и загрузить как .js, несколько макросов — пакетом .r7m.</p>
      </article>
      <article class="card white size-h">
        <span>06 · подпись</span>
        <h2>Подпись</h2>
        <p>Макрос можно подписать. Флажок «Автостарт» запускает его при открытии документа.</p>
      </article>
    </section>

    <section class="editions" aria-label="Сборки">
      <article class="card white edition">
        <span>сборка</span>
        <h2>Макросы 2.0</h2>
        <p>Редактор. Код остаётся в документе, ключ не нужен.</p>
        <NuxtLink class="secondary" to="/plugins/macros-2.0">Страница плагина</NuxtLink>
      </article>
      <article class="card cream edition">
        <span>сборка</span>
        <h2>Макросы AI</h2>
        <p>Тот же редактор и чат. Вопрос и код уходят на сервер, нужен ключ из админки.</p>
        <NuxtLink class="secondary" to="/examples">Открыть примеры</NuxtLink>
      </article>
    </section>

    <SiteFooter />
  </main>
</template>
