<template>
  <div ref="host" class="code-host"></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import * as monaco from "monaco-editor"
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker"
import TsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker"

const props = defineProps<{
  modelValue: string
  editorName?: string
  readonly?: boolean
}>()

const emit = defineEmits<{
  "update:modelValue": [value: string]
}>()

const host = ref<HTMLElement | null>(null)
let view: monaco.editor.IStandaloneCodeEditor | null = null
let extra: monaco.IDisposable | null = null
let applying = false

const globalScope = globalThis as typeof globalThis & {
  MonacoEnvironment?: { getWorker: (workerId: string, label: string) => Worker }
}

if (!globalScope.MonacoEnvironment) {
  globalScope.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      if (label === "typescript" || label === "javascript")
        return new TsWorker()
      return new EditorWorker()
    },
  }
}

function apiEditor(name?: string) {
  if (name === "word" || name === "slide")
    return name
  return "cell"
}

async function applyLib(name?: string) {
  const kind = apiEditor(name)
  extra?.dispose()
  extra = null
  const text = await $fetch<string>(`/api/r7/${kind}/api.js`, { responseType: "text" }).catch(() => "")
  if (!text)
    return
  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: true,
    noSyntaxValidation: false,
  })
  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    allowNonTsExtensions: true,
    allowJs: true,
    checkJs: false,
  })
  extra = monaco.languages.typescript.javascriptDefaults.addExtraLib(text, `ts:r7/${kind}-api.js`)
}

function openEditor(el: HTMLElement | null) {
  if (!el || view)
    return
  view = monaco.editor.create(el, {
    value: props.modelValue || "",
    language: "javascript",
    readOnly: !!props.readonly,
    minimap: { enabled: false },
    fontSize: 13,
    fontFamily: "\"IBM Plex Mono\", ui-monospace, monospace",
    scrollBeyondLastLine: false,
    automaticLayout: true,
    tabSize: 2,
    wordWrap: "on",
  })
  view.onDidChangeModelContent(() => {
    if (!view || applying)
      return
    emit("update:modelValue", view.getValue())
  })
  void applyLib(props.editorName)
}

onMounted(() => openEditor(host.value))
watch(host, (el) => openEditor(el))

watch(() => props.modelValue, (value) => {
  if (!view || view.getValue() === (value || ""))
    return
  applying = true
  view.setValue(value || "")
  applying = false
})

watch(() => props.readonly, (value) => {
  view?.updateOptions({ readOnly: !!value })
})

watch(() => props.editorName, (value) => {
  applyLib(value)
})

onBeforeUnmount(() => {
  extra?.dispose()
  view?.dispose()
})
</script>
