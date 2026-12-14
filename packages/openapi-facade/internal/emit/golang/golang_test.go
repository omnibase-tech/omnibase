package golang

import (
	"strings"
	"testing"

	"github.com/omnibase-tech/openapi-facade/internal/emit"
	"github.com/omnibase-tech/openapi-facade/internal/ir"
	"github.com/omnibase-tech/openapi-facade/internal/spec"
	"github.com/omnibase-tech/openapi-facade/internal/testutil"
)

func TestEmitFacade(t *testing.T) {
	api, err := ir.Build(testutil.Document(), ir.Options{})
	if err != nil {
		t.Fatalf("build: %v", err)
	}
	result, err := New().Emit(api, emit.Options{GoPackage: "facade", GoTypesImport: "example.com/types"})
	if err != nil {
		t.Fatalf("emit: %v", err)
	}
	facade := content(t, result.Files, "facade.go")
	for _, want := range []string{
		"package facade",
		"omnibase \"example.com/types\"",
		"type Client struct",
		"func NewClient(configuration *omnibase.Configuration) *Client",
		"if configuration == nil {",
		"configuration = omnibase.NewConfiguration()",
		"*omnibase.APIClient",
		"type TenantsService struct",
		"API *omnibase.TenantsAPIService",
		"func newTenants(api *omnibase.APIClient) *TenantsService",
		"func (s *TenantsService) GetItem(ctx context.Context, params TenantsGetItemParams) (*omnibase.Item, error)",
		"request := s.API.GetItem(ctx, params.ItemID)",
		"request = request.Limit(*params.Limit)",
		"func (s *StripeConfigService) UpdateConfig(ctx context.Context, body omnibase.ConfigRequest) (*omnibase.ConfigResponse, error)",
		"request := s.API.UpdateConfig(ctx)",
		"request = request.ConfigRequest(body)",
	} {
		if !strings.Contains(facade, want) {
			t.Fatalf("facade missing %q\n%s", want, facade)
		}
	}
}

func TestEmitRequiresTypesImport(t *testing.T) {
	api, err := ir.Build(testutil.Document(), ir.Options{})
	if err != nil {
		t.Fatalf("build: %v", err)
	}
	if _, err := New().Emit(api, emit.Options{GoPackage: "facade"}); err == nil {
		t.Fatal("expected error without types_import")
	}
}

func TestEmitRejectsNamespaceOperationCollision(t *testing.T) {
	api := &ir.API{Root: &ir.Node{Children: []*ir.Node{{
		Segment: "stripe",
		Path:    []string{"stripe"},
		Operations: []ir.Operation{{
			ID:        "config",
			Namespace: []string{"stripe"},
			Tag:       "Stripe",
		}},
		Children: []*ir.Node{{Segment: "config", Path: []string{"stripe", "config"}}},
	}}}}
	if _, err := New().Emit(api, emit.Options{GoPackage: "facade", GoTypesImport: "example.com/types"}); err == nil {
		t.Fatal("expected collision error")
	}
}

func TestEmitRequiredParamsAndFormBodies(t *testing.T) {
	document, err := spec.Parse([]byte(`{
      "openapi": "3.0.0",
      "info": {"title": "T", "version": "1"},
      "tags": [
        {"name": "Auth", "x-namespace": ["auth"]},
        {"name": "Database", "x-namespace": ["database"]}
      ],
      "paths": {
        "/auth/sessions/token-exchange": {
          "get": {
            "operationId": "exchangeSessionToken",
            "tags": ["Auth"],
            "parameters": [
              {"name": "init_code", "in": "query", "required": true, "schema": {"type": "string"}},
              {"name": "return_to_code", "in": "query", "required": true, "schema": {"type": "string"}}
            ],
            "responses": {
              "200": {"content": {"application/json": {"schema": {"$ref": "#/components/schemas/ExchangeSessionTokenResponse"}}}}
            }
          }
        },
        "/database/migrations/down": {
          "post": {
            "operationId": "rollbackDatabaseMigrations",
            "tags": ["Database"],
            "requestBody": {
              "required": true,
              "content": {"multipart/form-data": {"schema": {
                "type": "object",
                "required": ["migrations", "steps"],
                "properties": {
                  "migrations": {"type": "string", "format": "binary"},
                  "steps": {"type": "string"}
                }
              }}}
            },
            "responses": {
              "200": {"content": {"application/json": {"schema": {"$ref": "#/components/schemas/MigrationsDownResponse"}}}}
            }
          }
        }
      },
      "components": {"schemas": {
        "ExchangeSessionTokenResponse": {"type": "object"},
        "MigrationsDownResponse": {"type": "object"}
      }}
    }`), "test.json")
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	api, err := ir.Build(document, ir.Options{})
	if err != nil {
		t.Fatalf("build: %v", err)
	}
	result, err := New().Emit(api, emit.Options{GoPackage: "facade", GoTypesImport: "example.com/types"})
	if err != nil {
		t.Fatalf("emit: %v", err)
	}
	facade := content(t, result.Files, "facade.go")

	for _, want := range []string{
		"func (s *AuthService) ExchangeSessionToken(ctx context.Context, params AuthExchangeSessionTokenParams) (*omnibase.ExchangeSessionTokenResponse, error)",
		"request = request.InitCode(params.InitCode)",
		"request = request.ReturnToCode(params.ReturnToCode)",
		"type DatabaseRollbackDatabaseMigrationsParams struct {",
		"Migrations *os.File",
		"if params.Migrations != nil {",
		"request = request.Migrations(params.Migrations)",
		"request = request.Steps(params.Steps)",
		"\"os\"",
	} {
		if !strings.Contains(facade, want) {
			t.Fatalf("facade missing %q\n%s", want, facade)
		}
	}
	if strings.Contains(facade, "params.InitCode != nil") {
		t.Fatalf("required query param should not be nil-guarded\n%s", facade)
	}
	if strings.Contains(facade, "Steps *string") {
		t.Fatalf("required form field should not be a pointer\n%s", facade)
	}
}

func TestEmitRejectsUntypedBody(t *testing.T) {
	document, err := spec.Parse([]byte(`{
      "openapi": "3.0.0",
      "info": {"title": "T", "version": "1"},
      "paths": {
        "/x": {
          "post": {
            "operationId": "inline",
            "tags": ["X"],
            "requestBody": {"content": {"application/json": {"schema": {"type": "object"}}}},
            "responses": {"200": {"description": "ok"}}
          }
        }
      }
    }`), "test.json")
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	api, err := ir.Build(document, ir.Options{})
	if err != nil {
		t.Fatalf("build: %v", err)
	}
	if _, err := New().Emit(api, emit.Options{GoPackage: "facade", GoTypesImport: "example.com/types"}); err == nil {
		t.Fatal("expected error for untyped body")
	}
}

func content(t *testing.T, files []emit.File, path string) string {
	t.Helper()
	for _, file := range files {
		if file.Path == path {
			return string(file.Content)
		}
	}
	t.Fatalf("missing file %s", path)
	return ""
}
