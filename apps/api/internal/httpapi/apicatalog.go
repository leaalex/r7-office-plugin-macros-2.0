package httpapi

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

var methodRe = regexp.MustCompile(`(?m)^(\w+)\.prototype\.(\w+)\s*=\s*function\s*\(([^)]*)\)`)

func (s *Server) apiCatalog(editor string) string {
	if editor == "common" || editor == "" {
		editor = "cell"
	}
	s.catalogMu.Lock()
	defer s.catalogMu.Unlock()
	if s.catalog == nil {
		s.catalog = map[string]string{}
	}
	if text, ok := s.catalog[editor]; ok {
		return text
	}
	path := filepath.Join(s.PluginsDir, "macros-2.0", "libs", editor, "api.js")
	raw, err := os.ReadFile(path)
	if err != nil {
		s.catalog[editor] = ""
		return ""
	}
	text := formatCatalog(string(raw))
	s.catalog[editor] = text
	return text
}

func formatCatalog(src string) string {
	matches := methodRe.FindAllStringSubmatchIndex(src, -1)
	var b strings.Builder
	for _, match := range matches {
		className := src[match[2]:match[3]]
		name := src[match[4]:match[5]]
		if name == "constructor" {
			continue
		}
		if className == "ApiInterface" {
			className = "Api"
		}
		params := compactParams(src[match[6]:match[7]])
		b.WriteString(className)
		b.WriteByte('.')
		b.WriteString(name)
		b.WriteByte('(')
		b.WriteString(params)
		b.WriteByte(')')
		if summary := firstSentence(src, match[0]); summary != "" {
			b.WriteString(" — ")
			b.WriteString(summary)
		}
		b.WriteByte('\n')
	}
	return b.String()
}

func compactParams(params string) string {
	params = strings.TrimSpace(params)
	if params == "" {
		return ""
	}
	parts := strings.Split(params, ",")
	names := make([]string, 0, len(parts))
	for _, part := range parts {
		name := strings.TrimSpace(part)
		if name == "" {
			continue
		}
		names = append(names, name)
	}
	return strings.Join(names, ", ")
}

func firstSentence(src string, methodAt int) string {
	head := src[:methodAt]
	start := strings.LastIndex(head, "/**")
	if start < 0 {
		return ""
	}
	comment := head[start:]
	var line string
	for _, raw := range strings.Split(comment, "\n") {
		text := strings.TrimSpace(raw)
		text = strings.TrimPrefix(text, "/**")
		text = strings.TrimPrefix(text, "*")
		text = strings.TrimPrefix(text, "*/")
		text = strings.TrimSpace(text)
		if text == "" || strings.HasPrefix(text, "@") {
			continue
		}
		line = text
		break
	}
	if line == "" {
		return ""
	}
	if i := strings.Index(line, ". "); i > 0 {
		line = line[:i+1]
	}
	return trimRunes(line, 160)
}
