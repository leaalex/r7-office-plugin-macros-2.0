# Выкладка в Docker

Наружу открыт один порт 80. Nginx отдаёт сайт и отправляет `/api` в Go. SQLite лежит в `data/app.sqlite` на хосте, пакеты плагинов — в `dist/plugins`.

## Подготовка

```bash
cp deploy/.env.example deploy/.env
```

В `deploy/.env` задайте `ADMIN_TOKEN`. Для чата «Макросы AI» добавьте `YANDEX_API_KEY` и `YANDEX_FOLDER_ID`. Без этих двух значений `POST /api/ai/chat` отвечает 503. Модель задаётся в `YANDEX_MODEL`, например `yandexgpt-lite/latest` или `aliceai-llm-flash/latest`. Если переменная пустая, используется `yandexgpt-lite`. Затем соберите пакет, который API будет отдавать по кнопке «Скачать»:

```bash
MACROS_API_URL=https://example.com ./scripts/pack-plugin.sh macros-2.0
```

`MACROS_API_URL` — адрес, с которого Р7 сможет открыть API. Для проверки на этой машине подойдёт `http://127.0.0.1`. Та же команда собирает и `macros-ai-<version>.plugin`: в этой редакции есть чат, и код макроса уходит в Yandex Cloud.

## Запуск

```bash
docker compose -f deploy/docker-compose.yml up --build
```

Сайт: `http://127.0.0.1`. Админка: `http://127.0.0.1/admin`.

Тома:

| Путь на хосте | В контейнере API | Зачем |
|---|---|---|
| `data` | `/data` | файл SQLite |
| `dist/plugins` | `/dist` | файлы `.plugin`, только чтение |
| `plugins` | `/plugins` | исходники и `libs/*/api.js`, только чтение |

Онлайн-макросы остаются в базе после перезапуска контейнера. Офлайн-макросы при старте снова читаются из `plugins`.
