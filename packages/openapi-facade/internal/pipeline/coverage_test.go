package pipeline

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/omnibase-tech/openapi-facade/internal/emit"
	"github.com/omnibase-tech/openapi-facade/internal/ir"
	"github.com/omnibase-tech/openapi-facade/internal/spec"
)

func TestEveryEmitterCoversEveryOperation(t *testing.T) {
	path := findRepoFile(t, filepath.Join("apps", "api", "docs", "openapi.json"))
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read spec: %v", err)
	}
	document, err := spec.Parse(data, path)
	if err != nil {
		t.Fatalf("parse spec: %v", err)
	}
	api, err := ir.Build(document, ir.Options{})
	if err != nil {
		t.Fatalf("build ir: %v", err)
	}

	seen := map[string]bool{}
	for _, emitter := range Emitters() {
		if seen[emitter.Name()] {
			continue
		}
		seen[emitter.Name()] = true

		t.Run(emitter.Name(), func(t *testing.T) {
			result, err := emitter.Emit(api, emit.Options{
				GoPackage:     "facade",
				GoTypesImport: "example.com/types",
				TSTypesImport: "@acme/types",
			})
			if err != nil {
				t.Fatalf("emit: %v", err)
			}
			if err := VerifyCoverage(emitter.Name(), api.Operations, result.Operations); err != nil {
				t.Fatal(err)
			}
		})
	}
}

func TestVerifyCoverageReportsEveryMissingOperation(t *testing.T) {
	ops := []ir.Operation{{ID: "beta"}, {ID: "alpha"}, {ID: "covered"}}

	err := VerifyCoverage("go", ops, []string{"covered"})
	if err == nil {
		t.Fatal("expected coverage error")
	}
	for _, id := range []string{"alpha", "beta"} {
		if !strings.Contains(err.Error(), id) {
			t.Fatalf("error missing %q: %v", id, err)
		}
	}
	if strings.Contains(err.Error(), "covered") {
		t.Fatalf("error should not list covered operation: %v", err)
	}
}

func findRepoFile(t *testing.T, rel string) string {
	t.Helper()
	dir, err := os.Getwd()
	if err != nil {
		t.Fatalf("getwd: %v", err)
	}
	for {
		path := filepath.Join(dir, rel)
		if _, err := os.Stat(path); err == nil {
			return path
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			t.Fatalf("could not find %s above %s", rel, dir)
		}
		dir = parent
	}
}
