#!/bin/sh
set -eu

slug="${1:?Укажите slug плагина, например macros-2.0}"
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
src="$root/plugins/$slug"
test -f "$src/config.json"

version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$src/config.json")
out="$root/dist/plugins/${slug}-${version}.plugin"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

set -- -a --exclude examples
if [ -L "$src/vendor/monaco" ]; then
  set -- -aL --exclude examples
fi
rsync "$@" "$src/" "$tmp/"

write_server_config() {
  target=$1
  ai=$2
  api_url=$(printf '%s' "${MACROS_API_URL:-}" | sed 's/\\/\\\\/g; s/"/\\"/g')
  if [ "$ai" = "1" ]; then
    printf 'window.MACROS_API_URL = "%s";\nwindow.MACROS_AI = true;\n' "$api_url" > "$target"
  else
    printf 'window.MACROS_API_URL = "%s";\n' "$api_url" > "$target"
  fi
}

write_server_config "$tmp/scripts/server-config.js" 0
mkdir -p "$root/dist/plugins"
rm -f "$out"
(
  cd "$tmp"
  zip -qr "$out" .
)
echo "$out"

if [ "$slug" = "macros-2.0" ]; then
  python3 - "$tmp/config.json" <<'PY'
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
  write_server_config "$tmp/scripts/server-config.js" 1
  if [ -d "$root/plugins/macros-ai/resources" ]; then
    cp -R "$root/plugins/macros-ai/resources/." "$tmp/resources/"
  fi
  ai_out="$root/dist/plugins/macros-ai-${version}.plugin"
  rm -f "$ai_out"
  (
    cd "$tmp"
    zip -qr "$ai_out" .
  )
  echo "$ai_out"
fi
