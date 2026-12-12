<script setup lang="ts">
type AccessKey = {
  id: number
  name: string
  prefix: string
  createdAt: string
  lastUsedAt: string
  revoked: boolean
}

type ExampleItem = {
  id: number
  slug: string
  pluginSlug: string
  editor: string
  title: string
  summary: string
  code: string
  scope: "offline" | "online"
}

usePageSeo({
  title: "Управление — плагины для Р7",
  description: "Ключи доступа и дополнительные примеры макросов.",
  path: "/admin",
  noindex: true,
})

const editors = [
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

const token = ref("")
const items = ref<ExampleItem[]>([])
const errorText = ref("")
const ready = ref(false)
const tab = ref<"keys" | "macros">("keys")
const keys = ref<AccessKey[]>([])
const keyName = ref("")
const freshKey = ref("")
const keysError = ref("")
const copied = ref(false)
const pendingRevoke = ref(0)
const pendingDelete = ref(false)
const query = ref("")
const editorFilter = ref("all")
const scopeFilter = ref("all")
const form = reactive({
  id: 0,
  slug: "",
  editor: "cell",
  title: "",
  summary: "",
  code: "(function()\n{\n\t\n})();",
  scope: "online" as "offline" | "online",
})

const locked = computed(() => form.scope === "offline" && form.id !== 0)
const activeKeys = computed(() => keys.value.filter(item => !item.revoked).length)
const visible = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return items.value.filter((item) => {
    if (editorFilter.value !== "all" && item.editor !== editorFilter.value)
      return false
    if (scopeFilter.value !== "all" && item.scope !== scopeFilter.value)
      return false
    if (!needle)
      return true
    return [item.title, item.summary, item.slug].join(" ").toLowerCase().includes(needle)
  })
})

function authHeaders() {
  return { Authorization: `Bearer ${token.value}` }
}

function resetForm() {
  form.id = 0
  form.slug = ""
  form.editor = "cell"
  form.title = ""
  form.summary = ""
  form.code = "(function()\n{\n\t\n})();"
  form.scope = "online"
  pendingDelete.value = false
}

function fill(item: ExampleItem) {
  form.id = item.id
  form.slug = item.slug
  form.editor = item.editor
  form.title = item.title
  form.summary = item.summary
  form.code = item.code
  form.scope = item.scope
  pendingDelete.value = false
  tab.value = "macros"
}

function when(value: string) {
  if (!value)
    return "ещё не было"
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return value
  return new Intl.DateTimeFormat("ru", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

async function load() {
  errorText.value = ""
  const secret = token.value.trim()
  if (!secret) {
    errorText.value = "Введите токен"
    return
  }
  token.value = secret
  try {
    keys.value = await $fetch<AccessKey[]>("/api/admin/keys", { headers: authHeaders() })
  }
  catch (error: any) {
    ready.value = false
    errorText.value = error?.status === 401 || error?.statusCode === 401
      ? "Токен не подошёл"
      : (error?.data?.error || "Ключи не открылись")
    return
  }
  sessionStorage.setItem("adminToken", token.value)
  ready.value = true
  try {
    items.value = await $fetch<ExampleItem[]>("/api/examples")
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Список макросов не открылся"
  }
}

async function createKey() {
  keysError.value = ""
  freshKey.value = ""
  copied.value = false
  try {
    const created = await $fetch<AccessKey & { key: string }>("/api/admin/keys", {
      method: "POST",
      body: { name: keyName.value },
      headers: authHeaders(),
    })
    freshKey.value = created.key
    keyName.value = ""
    keys.value = await $fetch<AccessKey[]>("/api/admin/keys", { headers: authHeaders() })
  }
  catch (error: any) {
    keysError.value = error?.data?.error || "Не удалось создать ключ"
  }
}

async function copyKey() {
  if (!freshKey.value)
    return
  try {
    await navigator.clipboard.writeText(freshKey.value)
    copied.value = true
  }
  catch {
    keysError.value = "Не удалось скопировать"
  }
}

async function revokeKey(id: number) {
  if (pendingRevoke.value !== id) {
    pendingRevoke.value = id
    return
  }
  keysError.value = ""
  try {
    await $fetch(`/api/admin/keys/${id}`, { method: "DELETE", headers: authHeaders() })
    pendingRevoke.value = 0
    keys.value = await $fetch<AccessKey[]>("/api/admin/keys", { headers: authHeaders() })
  }
  catch (error: any) {
    keysError.value = error?.data?.error || "Не удалось отозвать ключ"
  }
}

async function save() {
  errorText.value = ""
  const body = {
    pluginSlug: "macros-2.0",
    slug: form.slug,
    editor: form.editor,
    title: form.title,
    summary: form.summary,
    code: form.code,
  }
  try {
    if (form.id)
      await $fetch(`/api/admin/examples/${form.id}`, { method: "PUT", body, headers: authHeaders() })
    else
      await $fetch("/api/admin/examples", { method: "POST", body, headers: authHeaders() })
    resetForm()
    items.value = await $fetch<ExampleItem[]>("/api/examples")
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Не удалось сохранить"
  }
}

async function remove() {
  if (!form.id || locked.value)
    return
  if (!pendingDelete.value) {
    pendingDelete.value = true
    return
  }
  errorText.value = ""
  try {
    await $fetch(`/api/admin/examples/${form.id}`, { method: "DELETE", headers: authHeaders() })
    resetForm()
    items.value = await $fetch<ExampleItem[]>("/api/examples")
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Не удалось удалить"
  }
}

function logout() {
  token.value = ""
  sessionStorage.removeItem("adminToken")
  ready.value = false
  keys.value = []
  items.value = []
  freshKey.value = ""
  copied.value = false
  errorText.value = ""
  keysError.value = ""
  resetForm()
}

function startNew() {
  resetForm()
  tab.value = "macros"
}

onMounted(() => {
  token.value = sessionStorage.getItem("adminToken") || ""
  if (token.value)
    load()
})
</script>

<template>
  <main class="admin">
    <header class="bar">
      <div>
        <p class="kicker"><NuxtLink to="/">На главную</NuxtLink> · Р7 · админка</p>
        <h1 class="admin-title">Управление</h1>
      </div>
      <nav v-if="ready" class="tabs" aria-label="Разделы">
        <button type="button" :class="{ on: tab === 'keys' }" @click="tab = 'keys'">Ключи <em>{{ activeKeys }}</em></button>
        <button type="button" :class="{ on: tab === 'macros' }" @click="tab = 'macros'">Макросы <em>{{ items.length }}</em></button>
      </nav>
      <div class="bar-links">
        <NuxtLink to="/examples">Каталог</NuxtLink>
        <NuxtLink to="/">Сайт</NuxtLink>
        <button v-if="ready" type="button" @click="logout">Выйти</button>
      </div>
    </header>

    <section v-if="!ready" class="gate">
      <h2>Вход</h2>
      <p>Нужен токен администратора. После входа можно выдавать ключи для «Макросы AI» и править макросы каталога.</p>
      <form @submit.prevent="load">
        <label>
          Токен
          <input v-model="token" type="password" autocomplete="current-password" placeholder="ADMIN_TOKEN" />
        </label>
        <p v-if="errorText" class="error">{{ errorText }}</p>
        <button class="primary" type="submit">Войти</button>
      </form>
    </section>

    <section v-else-if="tab === 'keys'" class="sheet">
      <div class="sheet-head">
        <div>
          <h2>Ключи доступа</h2>
          <p>Ключ вставляют в плагин один раз. Он хранится в Р7 на компьютере пользователя и не попадает в документ. Здесь виден только префикс.</p>
        </div>
      </div>
      <form class="create" @submit.prevent="createKey">
        <label>
          Кому выдан
          <input v-model="keyName" required placeholder="Имя или команда" />
        </label>
        <button class="primary" type="submit">Создать ключ</button>
      </form>
      <div v-if="freshKey" class="secret">
        <p>Скопируйте ключ сейчас. Повторно он не показывается.</p>
        <div class="secret-row">
          <input readonly :value="freshKey" />
          <button class="quiet" type="button" @click="copyKey">{{ copied ? "Скопировано" : "Копировать" }}</button>
          <button class="quiet" type="button" @click="freshKey = ''">Скрыть</button>
        </div>
      </div>
      <p v-if="keysError" class="error">{{ keysError }}</p>
      <p v-if="!keys.length" class="empty">Ключей пока нет.</p>
      <table v-else class="keys">
        <thead>
          <tr>
            <th>Кому</th>
            <th>Ключ</th>
            <th>Создан</th>
            <th>Последний запрос</th>
            <th>Статус</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in keys" :key="item.id" :class="{ revoked: item.revoked }">
            <td>{{ item.name }}</td>
            <td class="mono">{{ item.prefix }}…</td>
            <td>{{ when(item.createdAt) }}</td>
            <td>{{ when(item.lastUsedAt) }}</td>
            <td><span class="state" :class="item.revoked ? 'off' : 'on'">{{ item.revoked ? "отозван" : "активен" }}</span></td>
            <td class="actions-cell">
              <button v-if="!item.revoked" class="quiet danger" type="button" @click="revokeKey(item.id)">
                {{ pendingRevoke === item.id ? "Точно отозвать" : "Отозвать" }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else class="split">
      <aside class="catalog">
        <div class="catalog-tools">
          <button class="primary" type="button" @click="startNew">Новый макрос</button>
          <input v-model="query" type="search" placeholder="Найти по названию" />
          <div class="chips">
            <button type="button" :class="{ on: editorFilter === 'all' }" @click="editorFilter = 'all'">Все</button>
            <button v-for="editor in editors" :key="editor.id" type="button" :class="{ on: editorFilter === editor.id }" @click="editorFilter = editor.id">{{ editor.label }}</button>
          </div>
          <select v-model="scopeFilter">
            <option value="all">Все источники</option>
            <option value="online">На сервере</option>
            <option value="offline">В комплекте плагина</option>
          </select>
        </div>
        <p class="count">{{ visible.length }} из {{ items.length }}</p>
        <p v-if="!visible.length" class="empty">Ничего не найдено.</p>
        <div v-else class="macro-list">
          <button
            v-for="item in visible"
            :key="item.id"
            type="button"
            :class="{ on: form.id === item.id }"
            @click="fill(item)"
          >
            <strong>{{ item.title }}</strong>
            <span>{{ editorLabel[item.editor] || item.editor }} · {{ item.scope === "online" ? "на сервере" : "в плагине" }}</span>
          </button>
        </div>
      </aside>

      <form class="editor" @submit.prevent="save">
        <div class="editor-head">
          <h2>{{ locked ? "Только просмотр" : (form.id ? "Правка" : "Новый макрос") }}</h2>
          <p v-if="form.id">{{ editorLabel[form.editor] || form.editor }} · {{ form.slug }}</p>
          <p v-else>Онлайн-макрос сразу попадает в каталог и в плагин, если у того задан адрес сервера.</p>
        </div>
        <div class="fields">
          <label>
            Название
            <input v-model="form.title" :disabled="locked" required />
          </label>
          <label>
            Редактор
            <select v-model="form.editor" :disabled="locked">
              <option v-for="editor in editors" :key="editor.id" :value="editor.id">{{ editor.label }}</option>
            </select>
          </label>
          <label class="wide">
            Кратко
            <input v-model="form.summary" :disabled="locked" />
          </label>
        </div>
        <label class="code-label">
          Код
          <ClientOnly>
            <CodeView v-model="form.code" :editor-name="form.editor" :readonly="locked" />
          </ClientOnly>
        </label>
        <p v-if="locked" class="hint">Этот макрос входит в комплект плагина. Его меняют в папке plugins и пересобирают пакет.</p>
        <p v-if="errorText" class="error">{{ errorText }}</p>
        <div class="editor-actions">
          <button v-if="!locked" class="primary" type="submit">Сохранить</button>
          <button class="quiet" type="button" @click="startNew">Очистить</button>
          <button v-if="form.id && !locked" class="quiet danger" type="button" @click="remove">
            {{ pendingDelete ? "Точно удалить" : "Удалить" }}
          </button>
        </div>
      </form>
    </section>
  </main>
</template>

<style scoped>
.admin {
  width: min(1180px, 100%);
  margin: 0 auto;
}

.bar {
  display: flex;
  align-items: flex-end;
  gap: 28px;
  padding: 4px 4px 16px;
  border-bottom: 1px solid rgba(28, 25, 22, 0.12);
}

.admin-title {
  margin: 4px 0 0;
  font: 700 28px/1.05 Onest, Manrope, sans-serif;
  letter-spacing: -0.03em;
}

.tabs {
  display: flex;
  gap: 6px;
  padding-bottom: 2px;
}

.tabs button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  padding: 8px 12px;
  font: 700 14px/1 Manrope, sans-serif;
  cursor: pointer;
}

.tabs button.on {
  background: var(--ink);
  color: #fff;
}

.tabs em {
  font-style: normal;
  font: 600 12px/1 "IBM Plex Mono", ui-monospace, monospace;
}

.bar-links {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.bar-links a,
.bar-links button,
.quiet {
  border: 1px solid rgba(28, 25, 22, 0.18);
  border-radius: 999px;
  background: transparent;
  color: var(--ink);
  padding: 8px 12px;
  font: 700 13px/1 Manrope, sans-serif;
  text-decoration: none;
  cursor: pointer;
}

.primary {
  border: none;
  border-radius: 999px;
  background: var(--ink);
  color: #fff;
  padding: 11px 16px;
  font: 800 14px/1 Manrope, sans-serif;
  cursor: pointer;
}

.primary:disabled,
.quiet:disabled {
  opacity: 0.45;
  cursor: default;
}

.danger {
  color: #8d2b24;
  border-color: #e4c4c0;
}

.gate {
  width: min(440px, 100%);
  margin: 48px auto 0;
  padding: 24px;
  border-radius: 18px;
  background: var(--white);
}

.gate h2,
.sheet h2,
.editor h2 {
  margin: 0;
  font: 700 26px/1.1 Onest, Manrope, sans-serif;
  letter-spacing: -0.03em;
}

.gate p,
.sheet-head p,
.editor-head p,
.hint {
  margin: 8px 0 0;
  color: var(--muted);
  font: 600 14px/1.45 Manrope, sans-serif;
}

.gate form,
.create,
.fields {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.gate label,
.create label,
.fields label,
.code-label {
  display: grid;
  gap: 6px;
  font: 700 13px/1.2 Manrope, sans-serif;
}

.admin input,
.admin select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgba(28, 25, 22, 0.18);
  border-radius: 10px;
  background: var(--white);
  color: var(--ink);
  font: 600 15px/1.3 Manrope, sans-serif;
}

.admin input:disabled,
.admin select:disabled {
  background: var(--gray);
}

.gate .primary {
  justify-self: start;
}

.sheet {
  margin-top: 20px;
}

.sheet-head {
  max-width: 40rem;
}

.create {
  grid-template-columns: minmax(220px, 360px) max-content;
  align-items: end;
  justify-content: start;
  margin: 18px 0;
}

.secret {
  margin-bottom: 16px;
  padding: 14px;
  border-radius: 14px;
  background: #fff4d6;
}

.secret p {
  margin: 0 0 8px;
  font: 700 14px/1.4 Manrope, sans-serif;
}

.secret-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.secret-row input {
  flex: 1;
  min-width: 220px;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 13px;
  font-weight: 500;
}

.keys {
  width: 100%;
  border-collapse: collapse;
  background: var(--white);
  border-radius: 16px;
  overflow: hidden;
}

.keys th,
.keys td {
  padding: 12px 14px;
  text-align: left;
  border-bottom: 1px solid rgba(28, 25, 22, 0.08);
  vertical-align: middle;
}

.keys th {
  font: 600 11px/1 "IBM Plex Mono", ui-monospace, monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.keys td {
  font: 600 14px/1.3 Manrope, sans-serif;
  white-space: nowrap;
}

.keys td:first-child {
  white-space: normal;
}

.keys tr.revoked td {
  color: var(--muted);
}

.mono {
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 12px;
  font-weight: 500;
}

.state {
  display: inline-flex;
  padding: 4px 8px;
  border-radius: 999px;
  font: 600 11px/1 "IBM Plex Mono", ui-monospace, monospace;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.state.on { background: var(--sage); }
.state.off { background: var(--gray); }

.actions-cell {
  width: 1%;
  white-space: nowrap;
  text-align: right;
}

.empty,
.count {
  margin: 8px 0;
  color: var(--muted);
  font: 600 14px/1.4 Manrope, sans-serif;
}

.split {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
  margin-top: 18px;
}

.catalog,
.editor {
  min-width: 0;
  padding: 14px;
  border-radius: 16px;
  background: var(--white);
}

.catalog-tools {
  display: grid;
  gap: 8px;
}

.catalog-tools .primary {
  justify-self: start;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chips button {
  border: none;
  border-radius: 999px;
  background: var(--gray);
  color: var(--ink);
  padding: 6px 10px;
  font: 700 12px/1 Manrope, sans-serif;
  cursor: pointer;
}

.chips button.on {
  background: var(--ink);
  color: #fff;
}

.macro-list {
  display: grid;
  gap: 4px;
  max-height: calc(100vh - 280px);
  margin-top: 8px;
  overflow: auto;
}

.macro-list button {
  display: grid;
  gap: 3px;
  width: 100%;
  padding: 10px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.macro-list button.on {
  background: var(--cream);
}

.macro-list strong {
  font: 700 15px/1.25 Manrope, sans-serif;
}

.macro-list span {
  color: var(--muted);
  font: 600 12px/1.3 Manrope, sans-serif;
}

.editor-head p {
  margin-top: 6px;
}

.fields {
  grid-template-columns: 1fr 180px;
}

.fields .wide,
.code-label {
  grid-column: 1 / -1;
}

.code-label {
  margin-top: 12px;
}

.editor :deep(.code-host) {
  height: 420px;
  margin-top: 0;
}

.editor-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.error {
  margin: 10px 0 0;
}

@media (max-width: 860px) {
  .bar {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .bar-links {
    margin-left: 0;
  }

  .create,
  .split,
  .fields {
    grid-template-columns: 1fr;
  }

  .keys {
    display: block;
    overflow-x: auto;
  }

  .macro-list {
    max-height: 320px;
  }
}
</style>
