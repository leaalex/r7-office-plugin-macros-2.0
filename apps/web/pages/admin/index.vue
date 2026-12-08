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

const editors = [
  { id: "cell", label: "Таблица" },
  { id: "word", label: "Текст" },
  { id: "slide", label: "Презентация" },
  { id: "common", label: "Общее" },
]

const token = ref("")
const items = ref<ExampleItem[]>([])
const errorText = ref("")
const ready = ref(false)
const keys = ref<AccessKey[]>([])
const keyName = ref("")
const freshKey = ref("")
const keysError = ref("")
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
}

function fill(item: ExampleItem) {
  form.id = item.id
  form.slug = item.slug
  form.editor = item.editor
  form.title = item.title
  form.summary = item.summary
  form.code = item.code
  form.scope = item.scope
}

async function load() {
  errorText.value = ""
  sessionStorage.setItem("adminToken", token.value)
  try {
    items.value = await $fetch<ExampleItem[]>("/api/examples")
    ready.value = true
    await loadKeys()
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Список не открылся"
  }
}

async function loadKeys() {
  keysError.value = ""
  try {
    keys.value = await $fetch<AccessKey[]>("/api/admin/keys", { headers: authHeaders() })
  }
  catch (error: any) {
    keysError.value = error?.data?.error || "Ключи не открылись"
  }
}

async function createKey() {
  keysError.value = ""
  freshKey.value = ""
  try {
    const created = await $fetch<AccessKey & { key: string }>("/api/admin/keys", {
      method: "POST",
      body: { name: keyName.value },
      headers: authHeaders(),
    })
    freshKey.value = created.key
    keyName.value = ""
    await loadKeys()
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
  }
  catch {
    keysError.value = "Не удалось скопировать"
  }
}

async function revokeKey(id: number) {
  keysError.value = ""
  try {
    await $fetch(`/api/admin/keys/${id}`, { method: "DELETE", headers: authHeaders() })
    await loadKeys()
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
    await load()
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Не удалось сохранить"
  }
}

async function remove() {
  if (!form.id || locked.value)
    return
  errorText.value = ""
  try {
    await $fetch(`/api/admin/examples/${form.id}`, { method: "DELETE", headers: authHeaders() })
    resetForm()
    await load()
  }
  catch (error: any) {
    errorText.value = error?.data?.error || "Не удалось удалить"
  }
}

onMounted(() => {
  token.value = sessionStorage.getItem("adminToken") || ""
  if (token.value)
    load()
})
</script>

<template>
  <main class="board wide">
    <header class="top">
      <div>
        <p class="kicker">Админка</p>
        <h1>Макросы</h1>
        <p class="lead">Онлайн-макросы попадают в каталог и в плагин, если у него задан адрес сервера. Макросы из комплекта плагина здесь только для просмотра.</p>
      </div>
      <div class="actions">
        <NuxtLink class="secondary" to="/examples">Каталог</NuxtLink>
        <NuxtLink class="secondary" to="/">На главную</NuxtLink>
      </div>
    </header>

    <section class="card white">
      <form class="token" @submit.prevent="load">
        <input v-model="token" type="password" autocomplete="current-password" placeholder="Токен администратора" />
        <button class="download" type="submit">Открыть</button>
      </form>
      <p v-if="errorText" class="error">{{ errorText }}</p>
      <div v-if="ready" class="rows">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="line"
          :class="{ active: form.id === item.id }"
          @click="fill(item)"
        >
          <span>{{ item.title }}</span>
          <span class="note">{{ item.editor }}</span>
          <span class="badge" :class="item.scope">{{ item.scope === "online" ? "на сервере" : "в плагине" }}</span>
        </button>
      </div>
    </section>

    <section v-if="ready" class="card white">
      <span>Ключи доступа</span>
      <p class="note">Ключ вставляют в плагин «Макросы AI». Он запоминается в Р7 на этом компьютере и не попадает в документ. В базе остаётся только отпечаток, сам ключ виден один раз.</p>
      <form class="token" @submit.prevent="createKey">
        <input v-model="keyName" placeholder="Кому выдан" required />
        <button class="download" type="submit">Создать ключ</button>
      </form>
      <p v-if="freshKey" class="note">Скопируйте ключ сейчас. Повторно он не показывается.</p>
      <div v-if="freshKey" class="token">
        <input readonly :value="freshKey" />
        <button class="ghost" type="button" @click="copyKey">Копировать</button>
      </div>
      <p v-if="keysError" class="error">{{ keysError }}</p>
      <div class="rows">
        <div v-for="item in keys" :key="item.id" class="keyline">
          <strong>{{ item.name }}</strong>
          <b class="note">{{ item.prefix }}…</b>
          <span class="badge" :class="{ online: !item.revoked }">{{ item.revoked ? "отозван" : "активен" }}</span>
          <button v-if="!item.revoked" class="ghost" type="button" @click="revokeKey(item.id)">Отозвать</button>
        </div>
      </div>
    </section>

    <section v-if="ready" class="card cream panel">
      <span>{{ locked ? "только просмотр" : (form.id ? "правка" : "новый макрос") }}</span>
      <form class="admin-form" @submit.prevent="save">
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
        <label>
          Кратко
          <input v-model="form.summary" :disabled="locked" />
        </label>
        <label>
          Код
          <ClientOnly>
            <CodeView v-model="form.code" :editor-name="form.editor" :readonly="locked" />
          </ClientOnly>
        </label>
        <p v-if="locked" class="note">Этот макрос входит в плагин. Его меняют в папке plugins и пересобирают пакет.</p>
        <div class="form-actions">
          <button v-if="!locked" class="download" type="submit">Сохранить</button>
          <button class="ghost" type="button" @click="resetForm">Новый</button>
          <button v-if="form.id && !locked" class="ghost" type="button" @click="remove">Удалить</button>
        </div>
      </form>
    </section>
  </main>
</template>
