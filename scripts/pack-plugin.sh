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

rsync -a --exclude examples "$src/" "$tmp/"
api_url=$(printf '%s' "${MACROS_API_URL:-}" | sed 's/\\/\\\\/g; s/"/\\"/g')
printf 'window.MACROS_API_URL = "%s";\n' "$api_url" > "$tmp/scripts/server-config.js"

mkdir -p "$root/dist/plugins"
rm -f "$out"
(
  cd "$tmp"
  zip -qr "$out" .
)
echo "$out"
