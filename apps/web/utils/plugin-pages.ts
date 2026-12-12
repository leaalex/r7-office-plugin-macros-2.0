export const pluginIcons: Record<string, string> = {
  "macros-2.0": "/icons/macros-2.0.svg",
  functions: "/icons/functions.svg",
  launcher: "/icons/launcher.svg",
  "macros-ai": "/icons/macros-ai.svg",
}

export type FeatureCard = {
  kicker: string
  title?: string
  text: string[]
  tone: string
  size: string
  stat?: string
}

export const pluginFeatures: Record<string, FeatureCard[]> = {
  functions: [
    {
      kicker: "01 · список",
      title: "Список и код",
      tone: "peach",
      size: "size-l",
      text: [
        "Слева список функций, справа код.",
        "Функция пишется как return function имя(аргументы) { ... }.",
        "После сохранения её вызывают из ячейки по имени FN_….",
      ],
    },
    {
      kicker: "02 · ячейка",
      title: "Вызов",
      tone: "cream",
      size: "size-s",
      text: ["В ячейке имя функции начинается с FN_."],
    },
    {
      kicker: "редактор",
      tone: "sage",
      size: "size-s",
      stat: "1",
      text: ["только таблица"],
    },
    {
      kicker: "03 · обмен",
      title: "Библиотека",
      tone: "coral",
      size: "size-h",
      text: ["Импорт и экспорт библиотеки открываются отдельным окном."],
    },
    {
      kicker: "04 · файл",
      title: "Имя файла",
      tone: "gray",
      size: "size-h",
      text: ["Имя файла к функциям добавляется только если включить эту галку."],
    },
  ],
  launcher: [
    {
      kicker: "01 · сайт",
      title: "С сайта",
      tone: "peach",
      size: "size-l",
      text: [
        "В окне два списка. Первый — пакеты с сайта.",
        "Кнопка скачивает плагин и ставит его в настольный Р7.",
      ],
    },
    {
      kicker: "02 · github",
      title: "GitHub",
      tone: "cream",
      size: "size-s",
      text: ["Второй список — файлы .plugin из последнего выпуска."],
    },
    {
      kicker: "после",
      title: "Заново",
      tone: "ink",
      size: "size-s",
      text: ["Р7 нужно полностью закрыть и открыть снова."],
    },
    {
      kicker: "03 · один раз",
      title: "Сам каталог",
      tone: "coral",
      size: "size-h",
      text: ["Каталог ставится один раз вручную. Дальше он ставит остальные плагины."],
    },
  ],
}

export const pluginBlurb: Record<string, string> = {
  functions: "Свои функции для ячеек таблицы.",
  launcher: "Скачивает пакет и ставит его в настольный Р7.",
}

export const pluginHowto: Record<string, string> = {
  functions: "В таблице откройте вкладку «Плагины» и нажмите «Функции 2.0».",
  launcher: "Откройте вкладку «Плагины» и нажмите «Каталог».",
}

export const homeCards: Record<string, string> = {
  "macros-2.0": "peach",
  launcher: "cream",
  functions: "sage",
}
