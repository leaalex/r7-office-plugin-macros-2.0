# Выкладка в Docker

На этом хосте наружу смотрит Traefik (`/apps/_proxy`), а не порт 80 контейнера. Nginx в compose отдаёт сайт и проксирует `/api` в Go по сети `proxy-net`. Маршрут: `Host(r7.leaalex.ru)` → `r7-nginx:80` (`/apps/_proxy/dynamic/r7-leaalex.yml`). SQLite — в `data/app.sqlite` на хосте, пакеты плагинов — в `dist/plugins`.

## Подготовка

```bash
cp deploy/.env.example deploy/.env
```

В `deploy/.env` задайте `ADMIN_TOKEN`. Для чата «Макросы AI» добавьте `YANDEX_API_KEY` и `YANDEX_FOLDER_ID`. Без этих двух значений `POST /api/ai/chat` отвечает 503. Сам чат ещё требует ключ доступа: его создают в админке и вставляют в плагин. Без ключа маршрут отвечает 401. Модель задаётся в `YANDEX_MODEL`, например `yandexgpt-lite/latest` или `aliceai-llm-flash/latest`. Если переменная пустая, используется `yandexgpt-lite`. Затем соберите пакет, который API будет отдавать по кнопке «Скачать»:

```bash
MACROS_API_URL=https://r7.leaalex.ru ./scripts/pack-plugin.sh macros-2.0
```

`MACROS_API_URL` — публичный HTTPS-адрес API для Р7. Та же команда собирает и `macros-ai-<version>.plugin`: в этой редакции есть чат, и код макроса уходит в Yandex Cloud.

DNS: `A`/`CNAME` `r7.leaalex.ru` → IP этого сервера (тот же Traefik, что обслуживает остальные `*.leaalex.ru`).

## Запуск

```bash
docker network create proxy-net   # один раз на хосте, если сети ещё нет
docker compose -f deploy/docker-compose.yml up -d --build
```

Сайт: `https://r7.leaalex.ru`. Админка: `https://r7.leaalex.ru/admin`.

Тома:

| Путь на хосте | В контейнере API | Зачем |
|---|---|---|
| `data` | `/data` | файл SQLite |
| `dist/plugins` | `/dist` | файлы `.plugin`, только чтение |
| `plugins` | `/plugins` | исходники и `libs/*/api.js`, только чтение |

Онлайн-макросы остаются в базе после перезапуска контейнера. Офлайн-макросы при старте снова читаются из `plugins`.
