package seed

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"

	"github.com/leaalex/r7-office-plugin-macros-2.0/apps/api/internal/store"
)

type pluginConfig struct {
	Name       string `json:"name"`
	NameLocale struct {
		RU string `json:"ru"`
	} `json:"nameLocale"`
	Version    string `json:"version"`
	Variations []struct {
		Description       string `json:"description"`
		DescriptionLocale struct {
			RU string `json:"ru"`
		} `json:"descriptionLocale"`
	} `json:"variations"`
}

type exampleMeta struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Editor  string `json:"editor"`
	Summary string `json:"summary"`
}

func Sync(st *store.Store, pluginsDir, distDir string) error {
	entries, err := os.ReadDir(pluginsDir)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	for _, entry := range entries {
		if !entry.IsDir() || strings.HasPrefix(entry.Name(), ".") {
			continue
		}
		slug := entry.Name()
		root := filepath.Join(pluginsDir, slug)
		cfg, err := readConfig(filepath.Join(root, "config.json"))
		if err != nil {
			if os.IsNotExist(err) {
				continue
			}
			return err
		}
		filePath := ""
		candidate := filepath.Join(distDir, slug+"-"+cfg.Version+".plugin")
		if _, err := os.Stat(candidate); err == nil {
			filePath = candidate
		}
		if err := st.UpsertPlugin(store.Plugin{
			Slug:     slug,
			Name:     cfg.displayName(),
			Version:  cfg.Version,
			Summary:  cfg.summary(),
			FilePath: filePath,
		}); err != nil {
			return err
		}
		items, err := readExamples(root)
		if err != nil {
			return err
		}
		if err := st.ReplaceOffline(slug, items); err != nil {
			return err
		}
	}
	return registerAI(st, pluginsDir, distDir)
}

func registerAI(st *store.Store, pluginsDir, distDir string) error {
	cfg, err := readConfig(filepath.Join(pluginsDir, "macros-2.0", "config.json"))
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	candidate := filepath.Join(distDir, "macros-ai-"+cfg.Version+".plugin")
	if _, err := os.Stat(candidate); err != nil {
		return nil
	}
	return st.UpsertPlugin(store.Plugin{
		Slug:     "macros-ai",
		Name:     "Макросы AI",
		Version:  cfg.Version,
		Summary:  "Редактор макросов с чатом. Код макроса и вопрос отправляются в Yandex Cloud.",
		FilePath: candidate,
	})
}

func (c pluginConfig) displayName() string {
	if c.NameLocale.RU != "" {
		return c.NameLocale.RU
	}
	return c.Name
}

func (c pluginConfig) summary() string {
	if len(c.Variations) == 0 {
		return ""
	}
	if c.Variations[0].DescriptionLocale.RU != "" {
		return c.Variations[0].DescriptionLocale.RU
	}
	return c.Variations[0].Description
}

func readConfig(path string) (pluginConfig, error) {
	var cfg pluginConfig
	raw, err := os.ReadFile(path)
	if err != nil {
		return cfg, err
	}
	err = json.Unmarshal(raw, &cfg)
	return cfg, err
}

func readExamples(pluginRoot string) ([]store.Example, error) {
	examplesRoot := filepath.Join(pluginRoot, "examples")
	if _, err := os.Stat(examplesRoot); os.IsNotExist(err) {
		return nil, nil
	}
	var items []store.Example
	err := filepath.Walk(examplesRoot, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			if os.IsNotExist(err) {
				return nil
			}
			return err
		}
		if info.IsDir() || info.Name() != "meta.json" {
			return nil
		}
		raw, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		var meta exampleMeta
		if err := json.Unmarshal(raw, &meta); err != nil {
			return err
		}
		code, err := os.ReadFile(filepath.Join(filepath.Dir(path), "macro.js"))
		if err != nil {
			return err
		}
		slug := meta.ID
		if slug == "" {
			slug = filepath.Base(filepath.Dir(path))
		}
		editor := meta.Editor
		if editor == "" {
			editor = filepath.Base(filepath.Dir(filepath.Dir(path)))
		}
		title := meta.Title
		if title == "" {
			title = slug
		}
		items = append(items, store.Example{
			Slug:    slug,
			Editor:  editor,
			Title:   title,
			Summary: meta.Summary,
			Code:    string(code),
		})
		return nil
	})
	return items, err
}
