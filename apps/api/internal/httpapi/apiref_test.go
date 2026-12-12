package httpapi

import (
	"os"
	"testing"
)

func TestParseAPIReferenceIncludesMethodDetails(t *testing.T) {
	raw, err := os.ReadFile("../../../../plugins/macros-2.0/libs/cell/api.js")
	if err != nil {
		t.Fatal(err)
	}
	classes := parseAPIReference(string(raw))
	var found *apiMethod
	for i := range classes {
		if classes[i].Name != "Api" {
			continue
		}
		for j := range classes[i].Methods {
			if classes[i].Methods[j].Name == "GetActiveSheet" {
				found = &classes[i].Methods[j]
				break
			}
		}
	}
	if found == nil {
		t.Fatal("нет Api.GetActiveSheet")
	}
	if found.Summary == "" {
		t.Fatal("нет описания")
	}
	if found.Signature == "" || found.Signature == "Api.GetActiveSheet" {
		t.Fatalf("подпись: %s", found.Signature)
	}
}
