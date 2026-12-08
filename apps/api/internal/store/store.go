package store

import (
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

type Plugin struct {
	Slug     string `json:"slug"`
	Name     string `json:"name"`
	Version  string `json:"version"`
	Summary  string `json:"summary"`
	FilePath string `json:"-"`
}

type Example struct {
	ID         int64  `json:"id"`
	PluginSlug string `json:"pluginSlug"`
	Slug       string `json:"slug"`
	Editor     string `json:"editor"`
	Title      string `json:"title"`
	Summary    string `json:"summary"`
	Code       string `json:"code"`
	Scope      string `json:"scope"`
	CreatedAt  string `json:"createdAt"`
	UpdatedAt  string `json:"updatedAt"`
}

type Store struct {
	db *sql.DB
}

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path+"?_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)")
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	return &Store{db: db}, nil
}

func (s *Store) Close() error { return s.db.Close() }

func (s *Store) Migrate(sqlText string) error {
	_, err := s.db.Exec(sqlText)
	return err
}

func (s *Store) UpsertPlugin(p Plugin) error {
	_, err := s.db.Exec(`
		INSERT INTO plugins (slug, name, version, summary, file_path)
		VALUES (?, ?, ?, ?, ?)
		ON CONFLICT(slug) DO UPDATE SET
			name = excluded.name,
			version = excluded.version,
			summary = excluded.summary,
			file_path = excluded.file_path
	`, p.Slug, p.Name, p.Version, p.Summary, p.FilePath)
	return err
}

func (s *Store) ListPlugins() ([]Plugin, error) {
	rows, err := s.db.Query(`SELECT slug, name, version, summary, file_path FROM plugins ORDER BY slug`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Plugin
	for rows.Next() {
		var p Plugin
		if err := rows.Scan(&p.Slug, &p.Name, &p.Version, &p.Summary, &p.FilePath); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	if out == nil {
		out = []Plugin{}
	}
	return out, rows.Err()
}

func (s *Store) Plugin(slug string) (Plugin, error) {
	var p Plugin
	err := s.db.QueryRow(`SELECT slug, name, version, summary, file_path FROM plugins WHERE slug = ?`, slug).
		Scan(&p.Slug, &p.Name, &p.Version, &p.Summary, &p.FilePath)
	return p, err
}

func (s *Store) ReplaceOffline(pluginSlug string, items []Example) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec(`DELETE FROM examples WHERE plugin_slug = ? AND scope = 'offline'`, pluginSlug); err != nil {
		return err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	for _, item := range items {
		if _, err := tx.Exec(`
			INSERT INTO examples (plugin_slug, slug, editor, title, summary, code, scope, created_at, updated_at)
			VALUES (?, ?, ?, ?, ?, ?, 'offline', ?, ?)
		`, pluginSlug, item.Slug, item.Editor, item.Title, item.Summary, item.Code, now, now); err != nil {
			return fmt.Errorf("%s/%s: %w", item.Editor, item.Slug, err)
		}
	}
	return tx.Commit()
}

func (s *Store) ListExamples(scope, editor string) ([]Example, error) {
	query := `SELECT id, plugin_slug, slug, editor, title, summary, code, scope, created_at, updated_at FROM examples WHERE 1=1`
	var args []any
	if scope != "" {
		query += ` AND scope = ?`
		args = append(args, scope)
	}
	if editor != "" {
		query += ` AND editor = ?`
		args = append(args, editor)
	}
	query += ` ORDER BY editor, title`
	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanExamples(rows)
}

func (s *Store) ExampleByEditorSlug(editor, slug string) (Example, error) {
	var item Example
	err := s.db.QueryRow(`
		SELECT id, plugin_slug, slug, editor, title, summary, code, scope, created_at, updated_at
		FROM examples WHERE editor = ? AND slug = ?
		ORDER BY CASE scope WHEN 'online' THEN 0 ELSE 1 END, id
		LIMIT 1
	`, editor, slug).Scan(
		&item.ID, &item.PluginSlug, &item.Slug, &item.Editor, &item.Title,
		&item.Summary, &item.Code, &item.Scope, &item.CreatedAt, &item.UpdatedAt,
	)
	return item, err
}

func (s *Store) CreateOnline(item Example) (Example, error) {
	if item.Slug == "" {
		item.Slug = Slugify(item.Title)
	}
	if item.Slug == "" {
		item.Slug = "macro"
	}
	slug, err := s.uniqueSlug(item.PluginSlug, item.Editor, item.Slug)
	if err != nil {
		return item, err
	}
	item.Slug = slug
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := s.db.Exec(`
		INSERT INTO examples (plugin_slug, slug, editor, title, summary, code, scope, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, 'online', ?, ?)
	`, item.PluginSlug, item.Slug, item.Editor, item.Title, item.Summary, item.Code, now, now)
	if err != nil {
		return item, err
	}
	id, err := res.LastInsertId()
	if err != nil {
		return item, err
	}
	item.ID = id
	item.Scope = "online"
	item.CreatedAt = now
	item.UpdatedAt = now
	return item, nil
}

func (s *Store) UpdateOnline(id int64, item Example) (Example, error) {
	current, err := s.exampleByID(id)
	if err != nil {
		return item, err
	}
	if current.Scope != "online" {
		return item, ErrReadOnly
	}
	if item.Slug == "" {
		item.Slug = current.Slug
	}
	if item.PluginSlug == "" {
		item.PluginSlug = current.PluginSlug
	}
	now := time.Now().UTC().Format(time.RFC3339)
	_, err = s.db.Exec(`
		UPDATE examples
		SET plugin_slug = ?, slug = ?, editor = ?, title = ?, summary = ?, code = ?, updated_at = ?
		WHERE id = ? AND scope = 'online'
	`, item.PluginSlug, item.Slug, item.Editor, item.Title, item.Summary, item.Code, now, id)
	if err != nil {
		return item, err
	}
	return s.exampleByID(id)
}

func (s *Store) DeleteOnline(id int64) error {
	current, err := s.exampleByID(id)
	if err != nil {
		return err
	}
	if current.Scope != "online" {
		return ErrReadOnly
	}
	_, err = s.db.Exec(`DELETE FROM examples WHERE id = ? AND scope = 'online'`, id)
	return err
}

var ErrReadOnly = errors.New("offline example is read-only")

func (s *Store) exampleByID(id int64) (Example, error) {
	var item Example
	err := s.db.QueryRow(`
		SELECT id, plugin_slug, slug, editor, title, summary, code, scope, created_at, updated_at
		FROM examples WHERE id = ?
	`, id).Scan(
		&item.ID, &item.PluginSlug, &item.Slug, &item.Editor, &item.Title,
		&item.Summary, &item.Code, &item.Scope, &item.CreatedAt, &item.UpdatedAt,
	)
	return item, err
}

func (s *Store) uniqueSlug(plugin, editor, slug string) (string, error) {
	base := slug
	for n := 2; n < 1000; n++ {
		var count int
		err := s.db.QueryRow(`SELECT COUNT(*) FROM examples WHERE plugin_slug = ? AND editor = ? AND slug = ?`, plugin, editor, slug).Scan(&count)
		if err != nil {
			return "", err
		}
		if count == 0 {
			return slug, nil
		}
		slug = fmt.Sprintf("%s-%d", base, n)
	}
	return "", fmt.Errorf("не удалось подобрать slug")
}

func scanExamples(rows *sql.Rows) ([]Example, error) {
	var out []Example
	for rows.Next() {
		var item Example
		if err := rows.Scan(
			&item.ID, &item.PluginSlug, &item.Slug, &item.Editor, &item.Title,
			&item.Summary, &item.Code, &item.Scope, &item.CreatedAt, &item.UpdatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, item)
	}
	if out == nil {
		out = []Example{}
	}
	return out, rows.Err()
}

func Slugify(title string) string {
	var b strings.Builder
	prevHyphen := false
	for _, r := range strings.ToLower(title) {
		s, ok := translit[r]
		if !ok {
			if r >= 'a' && r <= 'z' || r >= '0' && r <= '9' {
				b.WriteRune(r)
				prevHyphen = false
			} else if !prevHyphen && b.Len() > 0 {
				b.WriteByte('-')
				prevHyphen = true
			}
			continue
		}
		b.WriteString(s)
		prevHyphen = false
	}
	return strings.Trim(b.String(), "-")
}

var translit = map[rune]string{
	'а': "a", 'б': "b", 'в': "v", 'г': "g", 'д': "d", 'е': "e", 'ё': "e",
	'ж': "zh", 'з': "z", 'и': "i", 'й': "j", 'к': "k", 'л': "l", 'м': "m",
	'н': "n", 'о': "o", 'п': "p", 'р': "r", 'с': "s", 'т': "t", 'у': "u",
	'ф': "f", 'х': "h", 'ц': "c", 'ч': "ch", 'ш': "sh", 'щ': "sch", 'ъ': "",
	'ы': "y", 'ь': "", 'э': "e", 'ю': "yu", 'я': "ya",
}
