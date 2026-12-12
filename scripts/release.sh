#!/bin/sh
set -eu

slug="${1:?Укажите slug плагина, например macros-2.0}"
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Сначала закоммитьте изменения." >&2
  exit 1
fi

version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/plugins/$slug/config.json")
"$root/scripts/pack-plugin.sh" "$slug"
archive="$root/dist/plugins/${slug}-${version}.plugin"
tag="v${version}"
set -- "$archive"
ai="$root/dist/plugins/macros-ai-${version}.plugin"
if [ -f "$ai" ]; then
  set -- "$@" "$ai"
fi
for extra in functions launcher; do
  if [ "$extra" = "$slug" ]; then
    continue
  fi
  "$root/scripts/pack-plugin.sh" "$extra"
  extra_version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/plugins/$extra/config.json")
  set -- "$@" "$root/dist/plugins/${extra}-${extra_version}.plugin"
done

git tag "$tag"
git push origin "$tag"
gh release create "$tag" "$@" --title "Макросы 2.0 — ${version}" --notes "$(cat <<EOF
Пакеты версии ${version}.

- \`macros-2.0-${version}.plugin\` — редактор макросов.
- \`macros-ai-${version}.plugin\` — тот же редактор с чатом. Вопрос и код макроса уходят на сервер, для чата нужен ключ из админки.
- \`functions-1.0.0.plugin\` — свои функции для таблицы.
- \`launcher-1.0.0.plugin\` — каталог, который ставит остальные пакеты.

В Р7 откройте «Плагины», нажмите «Настройки» и установите файл вручную. После установки полностью перезапустите Р7.
EOF
)"
