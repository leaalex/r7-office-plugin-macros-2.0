#!/bin/sh
set -eu

slug="${1:?Укажите slug плагина, например macros-2.0}"
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
src="$root/plugins/$slug"
test -f "$src/config.json"

guid=$(python3 -c 'import json,sys; value=json.load(open(sys.argv[1]))["guid"]; print(value[4:] if value.startswith("asc.") else value)' "$src/config.json")
dest="$HOME/Library/Application Support/ru.nkt.r7-office-signature/data/sdkjs-plugins/$guid"

mkdir -p "$(dirname "$dest")"
rm -rf "$dest"
rsync -a --exclude examples "$src/" "$dest/"

api_url=$(printf '%s' "${MACROS_API_URL:-}" | sed 's/\\/\\\\/g; s/"/\\"/g')
printf 'window.MACROS_API_URL = "%s";\n' "$api_url" > "$dest/scripts/server-config.js"

echo "Скопировано в $dest"
echo "Полностью закройте Р7 и откройте снова."
