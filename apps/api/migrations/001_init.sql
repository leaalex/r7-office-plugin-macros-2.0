CREATE TABLE IF NOT EXISTS plugins (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  file_path TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS examples (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plugin_slug TEXT NOT NULL,
  slug TEXT NOT NULL,
  editor TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('offline', 'online')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (plugin_slug, editor, slug)
);
