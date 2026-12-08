package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"

	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/httpapi"
	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/seed"
	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/store"
)

func main() {
	addr := env("ADDR", ":8080")
	dbPath := env("DB_PATH", "data/app.sqlite")
	pluginsDir := env("PLUGINS_DIR", "plugins")
	distDir := env("DIST_DIR", "dist/plugins")
	migrations := env("MIGRATIONS_PATH", "migrations/001_init.sql")

	if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
		log.Fatal(err)
	}
	sqlText, err := os.ReadFile(migrations)
	if err != nil {
		log.Fatal(err)
	}
	st, err := store.Open(dbPath)
	if err != nil {
		log.Fatal(err)
	}
	defer st.Close()
	if err := st.Migrate(string(sqlText)); err != nil {
		log.Fatal(err)
	}
	if err := seed.Sync(st, pluginsDir, distDir); err != nil {
		log.Fatal(err)
	}

	srv := &httpapi.Server{
		Store:          st,
		PluginsDir:     pluginsDir,
		DistDir:        distDir,
		AdminToken:     os.Getenv("ADMIN_TOKEN"),
		YandexAPIKey:   os.Getenv("YANDEX_API_KEY"),
		YandexFolderID: os.Getenv("YANDEX_FOLDER_ID"),
		YandexModel:    yandexModel(),
	}
	log.Printf("api %s", addr)
	log.Fatal(http.ListenAndServe(addr, srv.Handler()))
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func yandexModel() string {
	if value := os.Getenv("YANDEX_MODEL"); value != "" {
		return value
	}
	if value := os.Getenv("YANDEX_CLOUD_MODEL"); value != "" {
		return value
	}
	return "yandexgpt-lite/latest"
}
