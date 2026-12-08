package store

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"strings"
	"time"
)

var ErrName = errors.New("нужно имя")

type AccessKey struct {
	ID         int64  `json:"id"`
	Name       string `json:"name"`
	Prefix     string `json:"prefix"`
	CreatedAt  string `json:"createdAt"`
	LastUsedAt string `json:"lastUsedAt"`
	Revoked    bool   `json:"revoked"`
}

func (s *Store) CreateAccessKey(name string) (AccessKey, string, error) {
	name = trimName(name)
	if name == "" {
		return AccessKey{}, "", ErrName
	}
	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return AccessKey{}, "", err
	}
	secret := "mk_" + hex.EncodeToString(buf)
	item := AccessKey{
		Name:      name,
		Prefix:    secret[:11],
		CreatedAt: time.Now().UTC().Format(time.RFC3339),
	}
	res, err := s.db.Exec(`
		INSERT INTO access_keys (name, prefix, key_hash, created_at)
		VALUES (?, ?, ?, ?)
	`, item.Name, item.Prefix, hashSecret(secret), item.CreatedAt)
	if err != nil {
		return AccessKey{}, "", err
	}
	item.ID, err = res.LastInsertId()
	if err != nil {
		return AccessKey{}, "", err
	}
	return item, secret, nil
}

func (s *Store) ListAccessKeys() ([]AccessKey, error) {
	rows, err := s.db.Query(`
		SELECT id, name, prefix, created_at, last_used_at, revoked_at
		FROM access_keys
		ORDER BY id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []AccessKey
	for rows.Next() {
		item, err := scanAccessKey(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, item)
	}
	if out == nil {
		out = []AccessKey{}
	}
	return out, rows.Err()
}

func (s *Store) RevokeAccessKey(id int64) error {
	res, err := s.db.Exec(`
		UPDATE access_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL
	`, time.Now().UTC().Format(time.RFC3339), id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) AcceptAccessKey(secret string) (int64, error) {
	var id int64
	var revoked sql.NullString
	err := s.db.QueryRow(`
		SELECT id, revoked_at FROM access_keys WHERE key_hash = ?
	`, hashSecret(secret)).Scan(&id, &revoked)
	if err != nil {
		return 0, err
	}
	if revoked.Valid {
		return 0, sql.ErrNoRows
	}
	_, err = s.db.Exec(`UPDATE access_keys SET last_used_at = ? WHERE id = ?`, time.Now().UTC().Format(time.RFC3339), id)
	if err != nil {
		return 0, err
	}
	return id, nil
}

func hashSecret(secret string) string {
	sum := sha256.Sum256([]byte(secret))
	return hex.EncodeToString(sum[:])
}

func trimName(name string) string {
	name = strings.Join(strings.Fields(name), " ")
	runes := []rune(name)
	if len(runes) > 80 {
		runes = runes[:80]
	}
	return string(runes)
}

type keyScanner interface {
	Scan(dest ...any) error
}

func scanAccessKey(row keyScanner) (AccessKey, error) {
	var item AccessKey
	var last, revoked sql.NullString
	err := row.Scan(&item.ID, &item.Name, &item.Prefix, &item.CreatedAt, &last, &revoked)
	if err != nil {
		return item, err
	}
	if last.Valid {
		item.LastUsedAt = last.String
	}
	item.Revoked = revoked.Valid
	return item, nil
}
