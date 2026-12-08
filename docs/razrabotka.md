# Разработка

Нужны Go 1.25+, Node.js 22 и Python 3 (его используют скрипты, чтобы прочитать `config.json`).

## Локально

Из корня репозитория:

```bash
./scripts/dev.sh
```

- API: `http://127.0.0.1:8080`
- сайт: `http://127.0.0.1:3000`
- админка: `http://127.0.0.1:3000/admin`, токен `dev`

Другой токен: `ADMIN_TOKEN=secret ./scripts/dev.sh`.

База создаётся в `data/app.sqlite`. Офлайн-макросы заливаются туда при каждом старте API.

## Новый онлайн-макрос

Откройте `/admin`, введите токен, заполните название, редактор, краткое описание и код. Сохранённый макрос сразу виден в каталоге. В Р7 он появится после сборки плагина с адресом сервера:

```bash
MACROS_API_URL=http://127.0.0.1:8080 ./scripts/install-local.sh macros-2.0
```

Пустой `MACROS_API_URL` оставляет плагин офлайн.

## Макросы AI

`./scripts/pack-plugin.sh macros-2.0` кладёт рядом второй архив `dist/plugins/macros-ai-<version>.plugin`. У него другой идентификатор и в окне есть чат. Установка этой редакции в Р7:

```bash
MACROS_API_URL=http://127.0.0.1:8080 MACROS_AI=1 ./scripts/install-local.sh macros-2.0
```

Чат ходит в `POST /api/ai/chat`. Без `YANDEX_API_KEY` и `YANDEX_FOLDER_ID` маршрут отвечает 503 «чат не настроен». Имя модели берётся из `YANDEX_MODEL` (или `YANDEX_CLOUD_MODEL`), по умолчанию `yandexgpt-lite/latest`. В системный промпт добавляется список методов из `plugins/macros-2.0/libs/<редактор>/api.js`, чтобы модель не называла методы, которых там нет. Сборка без флага `MACROS_AI` чат не показывает.

Панель агента при запуске закрыта и это состояние не запоминается. Каждое открытие спрашивает согласие: на сервер уходят вопрос и код макроса, имя и документ не передаются, переписка не сохраняется. Ответ не пишется в хранилище. Точка у кнопки «Агент» и строка в панели показывают, отвечает ли `MACROS_API_URL` на `GET /api/plugins`.

## Сборка

```bash
./scripts/build.sh
```

Скрипт упаковывает каждый плагин в `dist/plugins/<slug>-<version>.plugin`, собирает бинарник API в `dist/api` и собирает сайт.

Один плагин:

```bash
./scripts/pack-plugin.sh macros-2.0
```

В архив не входят `examples/`: офлайн-заготовки уже лежат в `scripts/snippets.js`. Адрес сервера записывается в `scripts/server-config.js` внутри архива из переменной `MACROS_API_URL`.

## Проверка в Р7

```bash
./scripts/install-local.sh macros-2.0
```

Копия попадает в каталог плагинов Р7. Редактор нужно полностью перезапустить.

## Новый офлайн-макрос

Новая папка внутри плагина:

```text
plugins/macros-2.0/examples/cell/moy-primer/macro.js
plugins/macros-2.0/examples/cell/moy-primer/meta.json
```

`meta.json`:

```json
{
  "id": "moy-primer",
  "title": "Мой пример",
  "editor": "cell",
  "editorLabel": "Таблица",
  "summary": "Что делает макрос"
}
```

Для текста редактор `word` и подпись «Текст», для презентации `slide` и подпись «Презентация». После перезапуска API запись появляется в каталоге со scope `offline`. Чтобы заготовка была внутри Р7 без сети, её также добавляют в `plugins/macros-2.0/scripts/snippets.js`.

## Релиз на GitHub

Рабочее дерево должно быть чистым. Скрипт ставит тег `macros-2.0-v1.0.8`, отправляет его и создаёт Release с архивом:

```bash
./scripts/release.sh macros-2.0
```

Нужны права на `git push` и команда `gh`.
