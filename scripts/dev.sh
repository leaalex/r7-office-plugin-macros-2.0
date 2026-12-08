#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
export ADDR="${ADDR:-:8080}"
export DB_PATH="${DB_PATH:-$root/data/app.sqlite}"
export PLUGINS_DIR="${PLUGINS_DIR:-$root/plugins}"
export DIST_DIR="${DIST_DIR:-$root/dist/plugins}"
export MIGRATIONS_PATH="${MIGRATIONS_PATH:-$root/apps/api/migrations/001_init.sql}"
export ADMIN_TOKEN="${ADMIN_TOKEN:-dev}"

cd "$root/apps/api"
go run ./cmd/api &
api_pid=$!
trap 'kill "$api_pid" 2>/dev/null || true' EXIT INT TERM

cd "$root/apps/web"
if [ ! -d node_modules ]; then
  npm install
fi
npm run dev -- --host 127.0.0.1 --port 3000
