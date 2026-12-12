package httpapi

import (
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"

	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/store"
)

type Server struct {
	Store          *store.Store
	PluginsDir     string
	DistDir        string
	AdminToken     string
	YandexAPIKey   string
	YandexFolderID string
	YandexModel    string
	chatLimit      chatLimiter
	catalogMu      sync.Mutex
	catalog        map[string]string
	reference      map[string][]apiClass
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/plugins", s.listPlugins)
	mux.HandleFunc("GET /api/plugins/{slug}/download", s.downloadPlugin)
	mux.HandleFunc("GET /api/examples", s.listExamples)
	mux.HandleFunc("GET /api/examples/{editor}/{slug}", s.getExample)
	mux.HandleFunc("GET /api/r7/{editor}/api.js", s.r7API)
	mux.HandleFunc("GET /api/r7/{editor}/reference", s.r7Reference)
	mux.HandleFunc("POST /api/ai/chat", s.chat)
	mux.HandleFunc("GET /api/admin/keys", s.admin(s.listKeys))
	mux.HandleFunc("POST /api/admin/keys", s.admin(s.createKey))
	mux.HandleFunc("DELETE /api/admin/keys/{id}", s.admin(s.revokeKey))
	mux.HandleFunc("POST /api/admin/examples", s.admin(s.createExample))
	mux.HandleFunc("PUT /api/admin/examples/{id}", s.admin(s.updateExample))
	mux.HandleFunc("DELETE /api/admin/examples/{id}", s.admin(s.deleteExample))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		mux.ServeHTTP(w, r)
	})
}

func (s *Server) listPlugins(w http.ResponseWriter, r *http.Request) {
	items, err := s.Store.ListPlugins()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *Server) downloadPlugin(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	item, err := s.Store.Plugin(slug)
	if errors.Is(err, sql.ErrNoRows) {
		http.NotFound(w, r)
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	path := resolveFile(s.DistDir, item)
	if path == "" {
		writeError(w, http.StatusNotFound, errors.New("пакет плагина ещё не собран"))
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Disposition", "attachment; filename=\""+filepath.Base(path)+"\"")
	http.ServeFile(w, r, path)
}

func (s *Server) listExamples(w http.ResponseWriter, r *http.Request) {
	scope := r.URL.Query().Get("scope")
	editor := r.URL.Query().Get("editor")
	if scope != "" && scope != "offline" && scope != "online" {
		writeError(w, http.StatusBadRequest, errors.New("scope должен быть offline или online"))
		return
	}
	if editor != "" && !validEditor(editor) {
		writeError(w, http.StatusBadRequest, errors.New("неизвестный редактор"))
		return
	}
	items, err := s.Store.ListExamples(scope, editor)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *Server) getExample(w http.ResponseWriter, r *http.Request) {
	item, err := s.Store.ExampleByEditorSlug(r.PathValue("editor"), r.PathValue("slug"))
	if errors.Is(err, sql.ErrNoRows) {
		http.NotFound(w, r)
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (s *Server) r7API(w http.ResponseWriter, r *http.Request) {
	editor := r.PathValue("editor")
	if editor == "common" {
		editor = "cell"
	}
	if !validEditor(editor) || editor == "common" {
		http.NotFound(w, r)
		return
	}
	path := filepath.Join(s.PluginsDir, "macros-2.0", "libs", editor, "api.js")
	if _, err := os.Stat(path); err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	http.ServeFile(w, r, path)
}

func (s *Server) createExample(w http.ResponseWriter, r *http.Request) {
	item, err := readExample(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	if item.PluginSlug == "" {
		item.PluginSlug = "macros-2.0"
	}
	created, err := s.Store.CreateOnline(item)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (s *Server) updateExample(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, errors.New("некорректный id"))
		return
	}
	item, err := readExample(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	updated, err := s.Store.UpdateOnline(id, item)
	if errors.Is(err, sql.ErrNoRows) {
		http.NotFound(w, r)
		return
	}
	if errors.Is(err, store.ErrReadOnly) {
		writeError(w, http.StatusForbidden, err)
		return
	}
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) deleteExample(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, errors.New("некорректный id"))
		return
	}
	err = s.Store.DeleteOnline(id)
	if errors.Is(err, sql.ErrNoRows) {
		http.NotFound(w, r)
		return
	}
	if errors.Is(err, store.ErrReadOnly) {
		writeError(w, http.StatusForbidden, err)
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) admin(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if s.AdminToken == "" || r.Header.Get("Authorization") != "Bearer "+s.AdminToken {
			writeError(w, http.StatusUnauthorized, errors.New("нужен токен администратора"))
			return
		}
		next(w, r)
	}
}

func readExample(r *http.Request) (store.Example, error) {
	var item store.Example
	defer r.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		return item, err
	}
	if err := json.Unmarshal(raw, &item); err != nil {
		return item, errors.New("ожидается JSON")
	}
	item.Title = strings.TrimSpace(item.Title)
	item.Editor = strings.TrimSpace(item.Editor)
	item.Code = strings.TrimSpace(item.Code)
	item.Slug = strings.TrimSpace(item.Slug)
	item.PluginSlug = strings.TrimSpace(item.PluginSlug)
	if item.Title == "" || item.Code == "" {
		return item, errors.New("нужны название и код")
	}
	if !validEditor(item.Editor) {
		return item, errors.New("редактор: cell, word, slide или common")
	}
	return item, nil
}

func validEditor(editor string) bool {
	switch editor {
	case "cell", "word", "slide", "common":
		return true
	default:
		return false
	}
}

func resolveFile(dist string, item store.Plugin) string {
	if item.FilePath != "" {
		if _, err := os.Stat(item.FilePath); err == nil {
			return item.FilePath
		}
	}
	path := filepath.Join(dist, item.Slug+"-"+item.Version+".plugin")
	if _, err := os.Stat(path); err == nil {
		return path
	}
	return ""
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func writeError(w http.ResponseWriter, status int, err error) {
	writeJSON(w, status, map[string]string{"error": err.Error()})
}
