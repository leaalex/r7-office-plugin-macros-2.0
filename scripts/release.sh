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
tag="${slug}-v${version}"

git tag "$tag"
git push origin "$tag"
gh release create "$tag" "$archive" --title "$tag" --notes "Пакет ${slug} ${version}"
