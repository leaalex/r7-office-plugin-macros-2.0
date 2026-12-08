package httpapi

import (
	"os"
	"strings"
	"testing"
)

func TestFormatCatalogIncludesKnownMethod(t *testing.T) {
	raw, err := os.ReadFile("../../../../plugins/macros-2.0/libs/cell/api.js")
	if err != nil {
		t.Fatal(err)
	}
	text := formatCatalog(string(raw))
	if !strings.Contains(text, "Api.GetActiveSheet()") {
		t.Fatalf("нет Api.GetActiveSheet, начало:\n%s", trimRunes(text, 400))
	}
	if strings.Contains(text, ".constructor(") {
		t.Fatal("в список попал constructor")
	}
	if strings.Count(text, "\n") < 200 {
		t.Fatalf("слишком мало методов: %d", strings.Count(text, "\n"))
	}
}
