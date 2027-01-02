package fakeses

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"slices"
	"strings"
	"sync"
)

const accountARN = "arn:aws:ses:us-east-1:123456789012"

type Email struct {
	Tenant  string
	From    string
	To      string
	Subject string
}

type identity struct {
	verified bool
	mailFrom string
	tags     []map[string]string
}

type Server struct {
	*httptest.Server
	mu         sync.Mutex
	tenants    map[string][]string
	identities map[string]*identity
	emails     []Email
	sendError  string
	tenantDown bool
}

func New(platformIdentity string) *Server {
	s := &Server{
		tenants:    map[string][]string{},
		identities: map[string]*identity{platformIdentity: {verified: true}},
	}
	s.Server = httptest.NewServer(http.HandlerFunc(s.handle))
	return s
}

func IdentityARN(name string) string { return accountARN + ":identity/" + name }

func (s *Server) VerifyIdentity(name string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.identities[name].verified = true
}

func (s *Server) AddUntaggedIdentity(name string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.identities[name] = &identity{verified: true}
}

func (s *Server) HasIdentity(name string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.identities[name] != nil
}

func (s *Server) TenantResources(name string) ([]string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	resources, ok := s.tenants[name]
	return slices.Clone(resources), ok
}

func (s *Server) LastEmail() Email {
	s.mu.Lock()
	defer s.mu.Unlock()
	if len(s.emails) == 0 {
		return Email{}
	}
	return s.emails[len(s.emails)-1]
}

func (s *Server) FailSends(errorType string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sendError = errorType
}

func (s *Server) SetTenantsDown(down bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.tenantDown = down
}

func (s *Server) handle(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()
	raw, _ := io.ReadAll(r.Body)
	body := map[string]any{}
	_ = json.Unmarshal(raw, &body)
	path := strings.TrimPrefix(r.URL.Path, "/v2/email")
	name, _ := body["TenantName"].(string)
	arn, _ := body["ResourceArn"].(string)
	resources, exists := s.tenants[name]

	if s.tenantDown && strings.HasPrefix(path, "/tenants") {
		fail(w, http.StatusBadRequest, "BadRequestException")
		return
	}

	switch {
	case path == "/tenants":
		if exists {
			fail(w, http.StatusBadRequest, "AlreadyExistsException")
			return
		}
		s.tenants[name] = []string{}
		reply(w, map[string]any{"TenantName": name, "TenantArn": accountARN + ":tenant/" + name + "/tn-1"})
	case strings.HasPrefix(path, "/tenants") && path != "/tenants/suppression" && !exists:
		fail(w, http.StatusNotFound, "NotFoundException")
	case path == "/tenants/get":
		reply(w, map[string]any{"Tenant": map[string]any{
			"TenantName": name, "TenantId": "tn-1", "TenantArn": accountARN + ":tenant/" + name + "/tn-1",
		}})
	case path == "/tenants/delete":
		delete(s.tenants, name)
		reply(w, map[string]any{})
	case path == "/tenants/resources":
		if slices.Contains(resources, arn) {
			fail(w, http.StatusBadRequest, "AlreadyExistsException")
			return
		}
		s.tenants[name] = append(resources, arn)
		reply(w, map[string]any{})
	case path == "/tenants/resources/delete":
		s.tenants[name] = slices.DeleteFunc(resources, func(item string) bool { return item == arn })
		reply(w, map[string]any{})
	case path == "/tenants/resources/list":
		list := []map[string]string{}
		for _, resource := range resources {
			list = append(list, map[string]string{"ResourceArn": resource})
		}
		reply(w, map[string]any{"TenantResources": list})
	case path == "/outbound-emails":
		s.send(w, body, name)
	case strings.HasPrefix(path, "/identities"):
		s.handleIdentity(w, r.Method, strings.TrimPrefix(strings.TrimPrefix(path, "/identities"), "/"), body)
	default:
		reply(w, map[string]any{})
	}
}

func (s *Server) send(w http.ResponseWriter, body map[string]any, tenant string) {
	if s.sendError != "" {
		fail(w, http.StatusBadRequest, s.sendError)
		return
	}
	var email struct {
		FromEmailAddress string
		Destination      struct{ ToAddresses []string }
		Content          struct {
			Simple struct{ Subject struct{ Data string } }
		}
	}
	raw, _ := json.Marshal(body)
	_ = json.Unmarshal(raw, &email)
	s.emails = append(s.emails, Email{
		Tenant: tenant, From: email.FromEmailAddress,
		To: strings.Join(email.Destination.ToAddresses, ","), Subject: email.Content.Simple.Subject.Data,
	})
	reply(w, map[string]any{"MessageId": "ses-message-1"})
}

func (s *Server) handleIdentity(w http.ResponseWriter, method, path string, body map[string]any) {
	if path == "" {
		name, _ := body["EmailIdentity"].(string)
		created := &identity{}
		raw, _ := json.Marshal(body["Tags"])
		_ = json.Unmarshal(raw, &created.tags)
		s.identities[name] = created
		reply(w, map[string]any{})
		return
	}
	name, isMailFrom := strings.CutSuffix(path, "/mail-from")
	name, _ = url.PathUnescape(name)
	current := s.identities[name]
	if current == nil {
		fail(w, http.StatusNotFound, "NotFoundException")
		return
	}
	switch {
	case isMailFrom:
		current.mailFrom, _ = body["MailFromDomain"].(string)
		reply(w, map[string]any{})
	case method == http.MethodDelete:
		delete(s.identities, name)
		reply(w, map[string]any{})
	default:
		reply(w, map[string]any{
			"VerifiedForSendingStatus": current.verified,
			"DkimAttributes":           map[string]any{"Tokens": []string{"k1", "k2", "k3"}},
			"MailFromAttributes":       map[string]any{"MailFromDomain": current.mailFrom, "BehaviorOnMxFailure": "USE_DEFAULT_VALUE"},
			"Tags":                     current.tags,
		})
	}
}

func reply(w http.ResponseWriter, body any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(body)
}

func fail(w http.ResponseWriter, status int, errorType string) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Amzn-ErrorType", errorType)
	w.WriteHeader(status)
	_, _ = w.Write([]byte(`{"message":"no"}`))
}
