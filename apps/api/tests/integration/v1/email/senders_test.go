package email_test

import (
	"encoding/json"
	"fmt"
	"net/http"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	sdk "github.com/omnibase-tech/omnibase/sdk/go"

	"api/internal/services/email_senders"
	"api/tests/fakeses"
	"api/tests/helpers"
	h "api/tests/helpers/v1"
	"api/tests/testenv"
)

type emailTenant struct {
	id, ownerID string
}

func newEmailTenant(t *testing.T, client *sdk.APIClient, permissions ...string) emailTenant {
	t.Helper()
	id := helpers.UniqueID()
	email := fmt.Sprintf("email-%s@example.com", id)
	ownerID := h.CreateUser(t, client, email, fmt.Sprintf("pwd-%s-aZ09!", id))
	tenant := h.CreateTenant(t, client, ownerID, "Email "+id, email).Tenant
	if len(permissions) > 0 {
		for _, role := range h.ListRoles(t, client, tenant.Id) {
			if role.RoleName == "owner" {
				h.UpdateRole(t, client, ownerID, tenant.Id, role.Id, append(role.Permissions, permissions...))
			}
		}
	}
	return emailTenant{id: tenant.Id, ownerID: ownerID}
}

func (e emailTenant) call(t *testing.T, method, path, body string, out any) int {
	t.Helper()
	resp := testenv.APIRequest(t, method, "/api/v1/email"+path, []byte(body), map[string]string{
		"X-Service-Key": "", "X-App-Key": testenv.ServiceKey, "X-User-Id": e.ownerID, "X-Tenant-Id": e.id,
	})
	if out != nil {
		require.NoError(t, json.NewDecoder(resp.Body).Decode(out))
	}
	return resp.StatusCode
}

func sesTenantOf(t *testing.T, env *testenv.Env, senderID string) string {
	t.Helper()
	conn, err := pgx.Connect(t.Context(), env.PostgresDSN)
	require.NoError(t, err)
	defer conn.Close(t.Context())
	var name string
	require.NoError(t, conn.QueryRow(t.Context(), `SELECT COALESCE(ses_tenant_name, '') FROM email.senders WHERE id = $1`, senderID).Scan(&name))
	return name
}

func TestEmailSenders(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}
	env := testenv.Start(t)
	testenv.StartAPI(t, env)
	client := testenv.NewSDKClient(t)
	tenant := newEmailTenant(t, client, "tenant#can_manage_email_senders")

	var billing, updates email_senders.EmailSender

	t.Run("needs the permission", func(t *testing.T) {
		other := newEmailTenant(t, client)
		assert.Equal(t, http.StatusForbidden, other.call(t, http.MethodGet, "/senders", "", nil))
		assert.Equal(t, http.StatusForbidden, other.call(t, http.MethodPost, "/senders", `{"name":"billing"}`, nil))
		assert.Equal(t, http.StatusForbidden, tenant.call(t, http.MethodGet, "/domains", "", nil))
	})

	t.Run("each sender gets its own SES tenant", func(t *testing.T) {
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/senders", `{"name":"billing","from_name":"Acme\r\nBilling"}`, &billing))
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/senders", `{"name":"updates"}`, &updates))
		assert.True(t, billing.IsDefault)
		assert.False(t, updates.IsDefault)
		assert.Equal(t, "ready", billing.Status)
		assert.Equal(t, "Acme Billing", billing.FromName)
		assert.Nil(t, billing.Address)

		first, second := sesTenantOf(t, env, billing.ID.String()), sesTenantOf(t, env, updates.ID.String())
		assert.NotEqual(t, first, second)
		resources, ok := ses.TenantResources(first)
		require.True(t, ok)
		assert.Contains(t, resources, fakeses.IdentityARN("test.omnibase"))
	})

	t.Run("rejects bad and repeated names", func(t *testing.T) {
		assert.Equal(t, http.StatusUnprocessableEntity, tenant.call(t, http.MethodPost, "/senders", `{"name":"Not Valid"}`, nil))
		assert.Equal(t, http.StatusConflict, tenant.call(t, http.MethodPost, "/senders", `{"name":"billing"}`, nil))
	})

	t.Run("sends with the default or the named sender", func(t *testing.T) {
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"One","body":"<p>1</p>"}`, nil))
		sent := ses.LastEmail()
		assert.Equal(t, sesTenantOf(t, env, billing.ID.String()), sent.Tenant)
		assert.Equal(t, `"Acme Billing" <noreply@test.omnibase>`, sent.From)

		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"Two","body":"<p>2</p>","sender":"updates"}`, nil))
		sent = ses.LastEmail()
		assert.Equal(t, sesTenantOf(t, env, updates.ID.String()), sent.Tenant)
		assert.Equal(t, "Two", sent.Subject)
	})

	t.Run("refuses senders and addresses that aren't the tenant's", func(t *testing.T) {
		other := newEmailTenant(t, client, "tenant#can_manage_email_senders")
		assert.Equal(t, http.StatusNotFound, other.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"x","body":"x","sender":"billing"}`, nil))
		assert.Equal(t, http.StatusNotFound, other.call(t, http.MethodPut, "/senders/"+billing.ID.String(), `{}`, nil))
		assert.Equal(t, http.StatusNotFound, other.call(t, http.MethodDelete, "/senders/"+billing.ID.String(), "", nil))
		assert.Equal(t, http.StatusNotFound, other.call(t, http.MethodGet, "/senders/"+billing.ID.String()+"/usage", "", nil))
		for _, from := range []string{"ceo@bank.example", "noreply@test.omnibase"} {
			body := fmt.Sprintf(`{"to":"a@example.net","subject":"x","body":"x","from":%q}`, from)
			assert.Equal(t, http.StatusBadRequest, tenant.call(t, http.MethodPost, "/send/html", body, nil), from)
			assert.Equal(t, http.StatusBadRequest, other.call(t, http.MethodPost, "/send/html", body, nil), from)
		}
	})

	t.Run("a tenant without senders uses the project's address", func(t *testing.T) {
		before := ses.LastEmail()
		other := newEmailTenant(t, client)
		require.Equal(t, http.StatusOK, other.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"Plain","body":"x"}`, nil))
		assert.Equal(t, before, ses.LastEmail())
	})

	t.Run("names a paused sender", func(t *testing.T) {
		ses.FailSends("SendingPausedException")
		defer ses.FailSends("")
		assert.Equal(t, http.StatusForbidden, tenant.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"x","body":"x"}`, nil))
	})

	t.Run("stops at the tenant's limit", func(t *testing.T) {
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/senders", `{"name":"third"}`, nil))
		assert.Equal(t, http.StatusForbidden, tenant.call(t, http.MethodPost, "/senders", `{"name":"fourth"}`, nil))
	})

	t.Run("changes the default", func(t *testing.T) {
		var changed email_senders.EmailSender
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPut, "/senders/"+updates.ID.String(), `{"from_name":"News","is_default":true}`, &changed))
		assert.True(t, changed.IsDefault)
		var list struct{ Senders []email_senders.EmailSender }
		require.Equal(t, http.StatusOK, tenant.call(t, http.MethodGet, "/senders", "", &list))
		defaults := 0
		for _, sender := range list.Senders {
			if sender.IsDefault {
				defaults++
			}
		}
		assert.Equal(t, 1, defaults)
	})

	t.Run("finishes setting up a sender on its first send", func(t *testing.T) {
		late := newEmailTenant(t, client, "tenant#can_manage_email_senders")
		ses.SetTenantsDown(true)
		defer ses.SetTenantsDown(false)
		var sender email_senders.EmailSender
		require.Equal(t, http.StatusOK, late.call(t, http.MethodPost, "/senders", `{"name":"late"}`, &sender))
		assert.Equal(t, "pending", sender.Status)
		assert.Equal(t, http.StatusOK, late.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"x","body":"x"}`, nil))
		assert.Equal(t, http.StatusServiceUnavailable, late.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"x","body":"x","sender":"late"}`, nil))
		ses.SetTenantsDown(false)
		require.Equal(t, http.StatusOK, late.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"Late","body":"x"}`, nil))
		assert.Equal(t, "Late", ses.LastEmail().Subject)
	})

	t.Run("deleting the tenant removes its senders", func(t *testing.T) {
		names := []string{sesTenantOf(t, env, billing.ID.String()), sesTenantOf(t, env, updates.ID.String())}
		ses.SetTenantsDown(true)
		resp, _ := h.DeleteTenant(t, client, tenant.ownerID, tenant.id)
		ses.SetTenantsDown(false)
		require.Equal(t, http.StatusInternalServerError, resp.StatusCode)

		resp, err := h.DeleteTenant(t, client, tenant.ownerID, tenant.id)
		helpers.EnsureOK(t, resp, err, "deleteTenant")
		for _, name := range names {
			_, ok := ses.TenantResources(name)
			assert.False(t, ok, name)
		}
	})
}

func TestProjectEmailSender(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}
	env := testenv.Start(t)
	testenv.StartAPI(t, env)
	client := testenv.NewSDKClient(t)

	call := func(method, path, body string) *http.Response {
		return testenv.APIRequest(t, method, "/api/v1/email"+path, []byte(body), nil)
	}
	resp := call(http.MethodPost, "/senders", `{"name":"project","from_name":"Project"}`)
	require.Equal(t, http.StatusOK, resp.StatusCode)
	var sender email_senders.EmailSender
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&sender))

	tenant := newEmailTenant(t, client)
	require.Equal(t, http.StatusOK, tenant.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"Shared","body":"x"}`, nil))
	assert.Equal(t, `"Project" <noreply@test.omnibase>`, ses.LastEmail().From)
	assert.Equal(t, http.StatusNotFound, tenant.call(t, http.MethodPost, "/send/html", `{"to":"a@example.net","subject":"x","body":"x","sender":"project"}`, nil))

	assert.Equal(t, http.StatusOK, call(http.MethodDelete, "/senders/"+sender.ID.String(), "").StatusCode)
}
