#!/bin/sh
set -eu

slug="${1:?Укажите slug плагина, например macros-2.0}"
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
src="$root/plugins/$slug"
test -f "$src/config.json"

ai=0
if [ "$slug" = "macros-2.0" ] && [ "${MACROS_AI:-}" = "1" ]; then
  ai=1
  guid="{C4E1A9B2-7F63-4D18-9A55-2E8B6F01D4C7}"
else
  guid=$(python3 -c 'import json,sys; value=json.load(open(sys.argv[1]))["guid"]; print(value[4:] if value.startswith("asc.") else value)' "$src/config.json")
fi
dest="$HOME/Library/Application Support/ru.nkt.r7-office-signature/data/sdkjs-plugins/$guid"

mkdir -p "$(dirname "$dest")"
rm -rf "$dest"
set -- -a --exclude examples
if [ -L "$src/vendor/monaco" ]; then
  set -- -aL --exclude examples
fi
rsync "$@" "$src/" "$dest/"

if [ "$ai" = "1" ]; then
  python3 - "$dest/config.json" <<'PY'
import json, sys
path = sys.argv[1]
with open(path, encoding="utf-8") as fh:
    cfg = json.load(fh)
cfg["guid"] = "asc.{C4E1A9B2-7F63-4D18-9A55-2E8B6F01D4C7}"
cfg["name"] = "Macros AI"
locale = cfg.get("nameLocale") or {}
for key in list(locale):
    locale[key] = "Макросы AI" if key == "ru" else "Macros AI"
cfg["nameLocale"] = locale
group = cfg.get("group")
if isinstance(group, dict):
    group["name"] = "Macros AI"
    group["rank"] = 0.5
with open(path, "w", encoding="utf-8") as fh:
    json.dump(cfg, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
PY
  if [ -d "$root/plugins/macros-ai/resources" ]; then
    cp -R "$root/plugins/macros-ai/resources/." "$dest/resources/"
  fi
fi

api_url=$(printf '%s' "${MACROS_API_URL:-}" | sed 's/\\/\\\\/g; s/"/\\"/g')
if [ "$ai" = "1" ]; then
  printf 'window.MACROS_API_URL = "%s";\nwindow.MACROS_AI = true;\n' "$api_url" > "$dest/scripts/server-config.js"
else
  printf 'window.MACROS_API_URL = "%s";\n' "$api_url" > "$dest/scripts/server-config.js"
fi

echo "Скопировано в $dest"
echo "Полностью закройте Р7 и откройте снова."
