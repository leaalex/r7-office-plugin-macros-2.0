package httpapi

import (
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

type apiParam struct {
	Name     string `json:"name"`
	Type     string `json:"type"`
	Text     string `json:"text"`
	Optional bool   `json:"optional"`
}

type apiMethod struct {
	Class       string     `json:"class"`
	Name        string     `json:"name"`
	Summary     string     `json:"summary"`
	Params      []apiParam `json:"params"`
	Returns     string     `json:"returns"`
	ReturnsText string     `json:"returnsText"`
	Signature   string     `json:"signature"`
}

type apiClass struct {
	Name    string      `json:"name"`
	Summary string      `json:"summary"`
	Methods []apiMethod `json:"methods"`
}

func (s *Server) r7Reference(w http.ResponseWriter, r *http.Request) {
	editor := r.PathValue("editor")
	if editor == "common" {
		editor = "cell"
	}
	if !validEditor(editor) || editor == "common" {
		http.NotFound(w, r)
		return
	}
	writeJSON(w, http.StatusOK, s.apiReference(editor))
}

func (s *Server) apiReference(editor string) []apiClass {
	s.catalogMu.Lock()
	defer s.catalogMu.Unlock()
	if s.reference == nil {
		s.reference = map[string][]apiClass{}
	}
	if cached, ok := s.reference[editor]; ok {
		return cached
	}
	path := filepath.Join(s.PluginsDir, "macros-2.0", "libs", editor, "api.js")
	raw, err := os.ReadFile(path)
	if err != nil {
		s.reference[editor] = []apiClass{}
		return s.reference[editor]
	}
	parsed := parseAPIReference(string(raw))
	s.reference[editor] = parsed
	return parsed
}

var (
	paramRe  = regexp.MustCompile(`^@param\s+\{([^}]+)\}\s+(\S+)\s*-?\s*(.*)$`)
	returnRe = regexp.MustCompile(`^@returns?\s+\{([^}]+)\}\s*(.*)$`)
)

func parseAPIReference(src string) []apiClass {
	classes := map[string]*apiClass{}
	var order []string
	ensure := func(name string) *apiClass {
		if name == "ApiInterface" {
			name = "Api"
		}
		if item, ok := classes[name]; ok {
			return item
		}
		item := &apiClass{Name: name}
		classes[name] = item
		order = append(order, name)
		return item
	}

	for i := 0; i < len(src); {
		start := strings.Index(src[i:], "/**")
		if start < 0 {
			break
		}
		start += i
		endRel := strings.Index(src[start:], "*/")
		if endRel < 0 {
			break
		}
		end := start + endRel + 2
		body := commentBody(src[start:end])
		next := strings.TrimLeft(src[end:], " \t\r\n")
		i = end
		if strings.HasPrefix(next, "function ") {
			name, _, ok := cutIdent(strings.TrimPrefix(next, "function "))
			if ok && name != "" {
				item := ensure(name)
				if item.Summary == "" {
					item.Summary = body.summary
				}
			}
			continue
		}
		className, methodName, params, ok := prototypeMethod(next)
		if !ok || methodName == "constructor" {
			continue
		}
		item := ensure(className)
		item.Methods = append(item.Methods, apiMethod{
			Class:       item.Name,
			Name:        methodName,
			Summary:     body.summary,
			Params:      body.params,
			Returns:     body.returns,
			ReturnsText: body.returnsText,
			Signature:   item.Name + "." + methodName + "(" + params + ")",
		})
	}

	out := make([]apiClass, 0, len(order))
	for _, name := range order {
		item := classes[name]
		if item.Summary == "" && len(item.Methods) == 0 {
			continue
		}
		out = append(out, *item)
	}
	return out
}

type comment struct {
	summary     string
	params      []apiParam
	returns     string
	returnsText string
}

func commentBody(raw string) comment {
	var text []string
	var parsed comment
	for _, line := range strings.Split(raw, "\n") {
		line = strings.TrimSpace(line)
		line = strings.TrimPrefix(line, "/**")
		line = strings.TrimPrefix(line, "*/")
		line = strings.TrimPrefix(line, "*")
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		if strings.HasPrefix(line, "@param") {
			if match := paramRe.FindStringSubmatch(line); match != nil {
				name := strings.Trim(match[2], "[]")
				if cut, _, ok := strings.Cut(name, "="); ok {
					name = cut
				}
				parsed.params = append(parsed.params, apiParam{
					Name:     name,
					Type:     strings.TrimSpace(match[1]),
					Text:     strings.TrimSpace(match[3]),
					Optional: strings.HasPrefix(match[2], "["),
				})
			}
			continue
		}
		if strings.HasPrefix(line, "@return") {
			if match := returnRe.FindStringSubmatch(line); match != nil {
				parsed.returns = strings.TrimSpace(match[1])
				parsed.returnsText = strings.TrimSpace(match[2])
			}
			continue
		}
		if strings.HasPrefix(line, "@") {
			continue
		}
		text = append(text, line)
	}
	parsed.summary = strings.Join(text, " ")
	return parsed
}

func prototypeMethod(src string) (className, methodName, params string, ok bool) {
	const marker = ".prototype."
	at := strings.Index(src, marker)
	if at <= 0 {
		return "", "", "", false
	}
	className = strings.TrimSpace(src[:at])
	if strings.ContainsAny(className, " \t\n=;") {
		return "", "", "", false
	}
	rest := src[at+len(marker):]
	name, rest, ok := cutIdent(rest)
	if !ok {
		return "", "", "", false
	}
	rest = strings.TrimLeft(rest, " \t")
	if !strings.HasPrefix(rest, "= function") && !strings.HasPrefix(rest, "=function") {
		return "", "", "", false
	}
	open := strings.Index(rest, "(")
	close := strings.Index(rest, ")")
	if open < 0 || close < open {
		return "", "", "", false
	}
	return className, name, compactParams(rest[open+1 : close]), true
}

func cutIdent(src string) (string, string, bool) {
	if src == "" || !isIdentStart(src[0]) {
		return "", src, false
	}
	i := 1
	for i < len(src) && isIdentPart(src[i]) {
		i++
	}
	return src[:i], src[i:], true
}

func isIdentStart(b byte) bool {
	return b == '_' || b == '$' || (b >= 'A' && b <= 'Z') || (b >= 'a' && b <= 'z')
}

func isIdentPart(b byte) bool {
	return isIdentStart(b) || (b >= '0' && b <= '9')
}
