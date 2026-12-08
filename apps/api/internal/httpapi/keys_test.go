package httpapi

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"

	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/store"
)

func testServer(t *testing.T) *Server {
	t.Helper()
	st, err := store.Open(filepath.Join(t.TempDir(), "app.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { st.Close() })
	sqlText, err := os.ReadFile(filepath.Join("..", "..", "migrations", "001_init.sql"))
	if err != nil {
		t.Fatal(err)
	}
	if err := st.Migrate(string(sqlText)); err != nil {
		t.Fatal(err)
	}
	return &Server{
		Store:          st,
		AdminToken:     "admin-test",
		YandexAPIKey:   "set",
		YandexFolderID: "folder",
	}
}

func TestChatRequiresAccessKey(t *testing.T) {
	srv := testServer(t)
	handler := srv.Handler()

	res := postChat(t, handler, "", `{"editor":"cell","message":"привет"}`)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("без ключа: %d", res.Code)
	}

	create := adminJSON(t, handler, http.MethodPost, "/api/admin/keys", `{"name":"Иван"}`)
	if create.Code != http.StatusCreated {
		t.Fatalf("создание: %d %s", create.Code, create.Body.String())
	}
	var created struct {
		ID     int64  `json:"id"`
		Prefix string `json:"prefix"`
		Key    string `json:"key"`
	}
	if err := json.Unmarshal(create.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(created.Key, "mk_") || !strings.HasPrefix(created.Key, created.Prefix) {
		t.Fatalf("ключ: %s prefix %s", created.Key, created.Prefix)
	}

	list := adminJSON(t, handler, http.MethodGet, "/api/admin/keys", "")
	if strings.Contains(list.Body.String(), created.Key) {
		t.Fatal("список вернул сам ключ")
	}

	denied := postChat(t, handler, "Bearer mk_wrong", `{"editor":"cell","message":"привет"}`)
	if denied.Code != http.StatusUnauthorized {
		t.Fatalf("чужой ключ: %d", denied.Code)
	}
	if _, err := srv.Store.AcceptAccessKey(created.Key); err != nil {
		t.Fatal(err)
	}

	revoke := adminJSON(t, handler, http.MethodDelete, "/api/admin/keys/"+jsonNumber(created.ID), "")
	if revoke.Code != http.StatusNoContent {
		t.Fatalf("отзыв: %d %s", revoke.Code, revoke.Body.String())
	}
	revoked := postChat(t, handler, "Bearer "+created.Key, `{"editor":"cell","message":"привет"}`)
	if revoked.Code != http.StatusUnauthorized {
		t.Fatalf("отозванный ключ: %d %s", revoked.Code, revoked.Body.String())
	}

	open := httptest.NewRequest(http.MethodGet, "/api/admin/keys", nil)
	got := httptest.NewRecorder()
	handler.ServeHTTP(got, open)
	if got.Code != http.StatusUnauthorized {
		t.Fatalf("список без токена: %d", got.Code)
	}
}

func jsonNumber(id int64) string {
	return strconv.FormatInt(id, 10)
}

func postChat(t *testing.T, handler http.Handler, auth, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/ai/chat", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	if auth != "" {
		req.Header.Set("Authorization", auth)
	}
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	return rec
}

func adminJSON(t *testing.T, handler http.Handler, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	var reader io.Reader
	if body != "" {
		reader = bytes.NewBufferString(body)
	}
	req := httptest.NewRequest(method, path, reader)
	req.Header.Set("Authorization", "Bearer admin-test")
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	return rec
}
