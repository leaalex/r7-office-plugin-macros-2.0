#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)

for dir in "$root"/plugins/*/; do
  [ -f "$dir/config.json" ] || continue
  slug=$(basename "$dir")
  "$root/scripts/pack-plugin.sh" "$slug"
done

(
  cd "$root/apps/api"
  go build -o "$root/dist/api" ./cmd/api
)

(
  cd "$root/apps/web"
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
  npm run build
)

echo "Сборка готова: $root/dist"
