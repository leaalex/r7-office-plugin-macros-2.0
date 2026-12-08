package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const (
	maxMessageRunes = 4000
	maxCodeRunes    = 20000
	chatPerMinute   = 20
)

type chatLimiter struct {
	mu   sync.Mutex
	hits map[string][]time.Time
}

func (l *chatLimiter) allow(ip string) bool {
	now := time.Now()
	cutoff := now.Add(-time.Minute)
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.hits == nil {
		l.hits = map[string][]time.Time{}
	}
	prev := l.hits[ip]
	kept := prev[:0]
	for _, stamp := range prev {
		if stamp.After(cutoff) {
			kept = append(kept, stamp)
		}
	}
	if len(kept) >= chatPerMinute {
		l.hits[ip] = kept
		return false
	}
	l.hits[ip] = append(kept, now)
	return true
}

type chatRequest struct {
	Editor  string `json:"editor"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

func (s *Server) chat(w http.ResponseWriter, r *http.Request) {
	if s.YandexAPIKey == "" || s.YandexFolderID == "" {
		writeError(w, http.StatusServiceUnavailable, errors.New("чат не настроен"))
		return
	}
	var body chatRequest
	raw, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	if err := json.Unmarshal(raw, &body); err != nil {
		writeError(w, http.StatusBadRequest, errors.New("ожидается JSON"))
		return
	}
	body.Message = strings.TrimSpace(body.Message)
	body.Editor = strings.TrimSpace(body.Editor)
	if body.Message == "" {
		writeError(w, http.StatusBadRequest, errors.New("нужен вопрос"))
		return
	}
	if body.Editor == "" {
		body.Editor = "cell"
	}
	if !validEditor(body.Editor) {
		writeError(w, http.StatusBadRequest, errors.New("редактор: cell, word, slide или common"))
		return
	}
	if utf8.RuneCountInString(body.Message) > maxMessageRunes {
		writeError(w, http.StatusBadRequest, errors.New("вопрос длиннее 4000 символов"))
		return
	}
	if utf8.RuneCountInString(body.Code) > maxCodeRunes {
		writeError(w, http.StatusBadRequest, errors.New("код длиннее 20000 символов"))
		return
	}
	if !s.chatLimit.allow(clientIP(r)) {
		writeError(w, http.StatusTooManyRequests, errors.New("слишком много вопросов, подождите минуту"))
		return
	}

	text, err := s.askYandex(r.Context(), body)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"text": text})
}

func (s *Server) askYandex(ctx context.Context, body chatRequest) (string, error) {
	prompt := s.systemPrompt(body.Editor)
	user := "Текущий код макроса:\n" + body.Code + "\n\nВопрос: " + body.Message
	payload := map[string]any{
		"modelUri": modelURI(s.YandexFolderID, s.YandexModel),
		"completionOptions": map[string]any{
			"stream":      false,
			"temperature": 0.3,
			"maxTokens":   2000,
		},
		"messages": []map[string]string{
			{"role": "system", "text": prompt},
			{"role": "user", "text": user},
		},
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://llm.api.cloud.yandex.net/foundationModels/v1/completion", bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Api-Key "+s.YandexAPIKey)
	req.Header.Set("x-folder-id", s.YandexFolderID)

	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", errors.New("нет связи с YandexGPT")
	}
	defer resp.Body.Close()
	respBody, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", err
	}
	if resp.StatusCode != http.StatusOK {
		return "", errors.New("YandexGPT ответил " + resp.Status)
	}
	var parsed struct {
		Result struct {
			Alternatives []struct {
				Message struct {
					Text string `json:"text"`
				} `json:"message"`
			} `json:"alternatives"`
		} `json:"result"`
	}
	if err := json.Unmarshal(respBody, &parsed); err != nil {
		return "", err
	}
	if len(parsed.Result.Alternatives) == 0 || strings.TrimSpace(parsed.Result.Alternatives[0].Message.Text) == "" {
		return "", errors.New("YandexGPT вернул пустой ответ")
	}
	return parsed.Result.Alternatives[0].Message.Text, nil
}

func modelURI(folder, model string) string {
	model = strings.TrimSpace(model)
	if model == "" {
		model = "yandexgpt-lite/latest"
	}
	if strings.Contains(model, "://") {
		return model
	}
	return "gpt://" + folder + "/" + strings.TrimPrefix(model, "/")
}

func (s *Server) systemPrompt(editor string) string {
	var b strings.Builder
	b.WriteString("Ты помогаешь писать макросы для Р7-Офис. Язык — JavaScript. В документе доступен глобальный объект Api. ")
	b.WriteString("Готовый макрос оборачивай в (function(){ ... })(); и клади код в блок ```javascript. ")
	b.WriteString("Не запускай макрос, только предлагай код. Редактор: " + editor + ".\n")
	b.WriteString("Вызывай только методы из списка ниже. Если подходящего метода нет, так и напиши. Не придумывай имена методов, классов и свойств.\n")
	if catalog := s.apiCatalog(editor); catalog != "" {
		b.WriteString("\nДоступные методы:\n")
		b.WriteString(catalog)
	}
	items, err := s.Store.ListExamples("", editor)
	if err != nil {
		return b.String()
	}
	added := 0
	for _, item := range items {
		if added == 3 {
			break
		}
		b.WriteString("\nПример «" + item.Title + "»:\n")
		b.WriteString(trimRunes(item.Code, 600))
		b.WriteString("\n")
		added++
	}
	return b.String()
}

func trimRunes(value string, limit int) string {
	if utf8.RuneCountInString(value) <= limit {
		return value
	}
	runes := []rune(value)
	return string(runes[:limit]) + "\n…"
}

func clientIP(r *http.Request) string {
	if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
		parts := strings.Split(forwarded, ",")
		return strings.TrimSpace(parts[0])
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}
