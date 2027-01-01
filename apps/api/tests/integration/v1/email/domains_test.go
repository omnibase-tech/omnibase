package email_test

import (
	"context"
	"net"
	"net/http"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"api/internal/config"
	"api/internal/database/repository"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
	"api/internal/services/email_senders/selfhosted"
	"api/tests/fakeses"
	"api/tests/helpers"
	h "api/tests/helpers/v1"
	"api/tests/testenv"
)

type fakeDNS struct {
	txt  map[string][]string
	mx   map[string]string
	down bool
}

func (d *fakeDNS) LookupTXT(_ context.Context, name string) ([]string, error) {
	if d.down {
		return nil, &net.DNSError{Err: "timeout", Name: name, IsTimeout: true}
	}
	if values, ok := d.txt[name]; ok {
		return values, nil
	}
	return nil, &net.DNSError{Err: "no such host", Name: name, IsNotFound: true}
}

func (d *fakeDNS) LookupMX(_ context.Context, name string) ([]*net.MX, error) {
	if host, ok := d.mx[name]; ok && !d.down {
		return []*net.MX{{Host: host + ".", Pref: 10}}, nil
	}
	return nil, &net.DNSError{Err: "no such host", Name: name, IsNotFound: true}
}

func (d *fakeDNS) add(records []backend.EmailDNSRecord) {
	for _, record := range records {
		switch record.Type {
		case "MX":
			d.mx[record.Name] = record.Value
		case "CNAME":
			d.txt[record.Name] = []string{"v=DKIM1; p=abc"}
		default:
			d.txt[record.Name] = append(d.txt[record.Name], record.Value)
		}
	}
}

func TestEmailDomains(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}
	env := testenv.Start(t)
	testenv.StartAPI(t, env)
	client := testenv.NewSDKClient(t)
	pool, err := pgxpool.New(t.Context(), env.PostgresDSN)
	require.NoError(t, err)
	defer pool.Close()

	repo := repository.New(pool)
	dns := &fakeDNS{txt: map[string][]string{}, mx: map[string]string{}}
	now := time.Now()
	clock := func() time.Time { return now }
	service := email_senders.New(email_senders.Deps{
		Repo: repo,
		Backend: selfhosted.New(selfhosted.Deps{
			Repo: repo, DNS: dns, Now: clock, FromEmail: "noreply@test.omnibase",
			Config: config.SESConfig{Region: "us-east-1", AccessKey: "test", SecretKey: "test", ConfigurationSet: "omnibase", TenantPrefix: "omnibase", Endpoint: ses.URL},
		}),
		Limit: 3,
		Now:   clock,
	})

	scopeOf := func(tenant emailTenant) email_senders.Scope { return email_senders.Scope{TenantID: &tenant.id} }
	ownerTenant, otherTenant := newEmailTenant(t, client), newEmailTenant(t, client)
	owner, other := scopeOf(ownerTenant), scopeOf(otherTenant)
	name := "mail." + helpers.UniqueID() + ".example"
	send := func(from string) (*email_senders.Delivery, error) {
		return service.Deliver(t.Context(), email_senders.DeliverArgs{
			TenantID: uuid.MustParse(ownerTenant.id), From: from, To: "a@example.net", Subject: "Hi", HTML: "x",
		})
	}

	squatted, err := service.CreateDomain(t.Context(), other, name)
	require.NoError(t, err)
	domain, err := service.CreateDomain(t.Context(), owner, " "+name+". ")
	require.NoError(t, err, "a claim without proof doesn't block the owner")
	assert.Equal(t, name, domain.Domain)
	assert.Equal(t, backend.StatusPending, domain.Status)
	require.Len(t, domain.Records, 7)
	assert.NotEqual(t, squatted.Records[0].Value, domain.Records[0].Value, "each claim has its own ownership record")

	sender, err := service.CreateSender(t.Context(), owner, "billing", email_senders.Settings{FromName: "Acme", DomainID: &domain.ID})
	require.NoError(t, err)
	assert.Nil(t, sender.Address)
	_, err = send("billing@" + name)
	assert.ErrorIs(t, err, backend.FromNotAllowedError, "not before the domain is verified")

	ses.VerifyIdentity(name)
	domain, err = service.CheckDomain(t.Context(), owner, domain.ID)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusPending, domain.Status, "SES alone doesn't prove which tenant owns it")

	dns.add(domain.Records)
	now = now.Add(time.Minute)
	listed, err := service.ListDomains(t.Context(), owner)
	require.NoError(t, err)
	require.Len(t, listed, 1)
	domain = &listed[0]
	assert.Equal(t, backend.StatusVerified, domain.Status)
	assert.NotNil(t, domain.VerifiedAt)
	for _, record := range domain.Records {
		assert.Equal(t, "found", record.Status, record.Purpose)
	}
	sesTenant := sesTenantOf(t, env, sender.ID.String())
	resources, _ := ses.TenantResources(sesTenant)
	assert.Contains(t, resources, fakeses.IdentityARN(name))

	_, err = send("")
	require.NoError(t, err)
	assert.Equal(t, `"Acme" <billing@`+name+`>`, ses.LastEmail().From)
	_, err = send("invoices@" + name)
	require.NoError(t, err)
	_, err = send("invoices@sub." + name)
	assert.ErrorIs(t, err, backend.FromNotAllowedError)

	squatted, err = service.CheckDomain(t.Context(), other, squatted.ID)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusPending, squatted.Status)
	dns.add(squatted.Records[:1])
	squatted, err = service.CheckDomain(t.Context(), other, squatted.ID)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusTaken, squatted.Status)
	_, err = service.CreateSender(t.Context(), other, "theft", email_senders.Settings{DomainID: &domain.ID})
	assert.ErrorIs(t, err, backend.DomainNotFoundError)
	require.NoError(t, service.DeleteDomain(t.Context(), other, squatted.ID))
	assert.True(t, ses.HasIdentity(name), "the owner still uses it")

	dns.down = true
	now = now.Add(100 * time.Hour)
	domain, err = service.CheckDomain(t.Context(), owner, domain.ID)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusVerified, domain.Status, "a DNS outage isn't a missing record")

	dns.down = false
	delete(dns.txt, "_omnibase."+name)
	domain, err = service.CheckDomain(t.Context(), owner, domain.ID)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusVerified, domain.Status, "there are 3 days to put it back")
	now = now.Add(73 * time.Hour)
	_, err = send("")
	require.NoError(t, err)
	assert.Equal(t, `"Acme" <noreply@test.omnibase>`, ses.LastEmail().From)
	resources, _ = ses.TenantResources(sesTenant)
	assert.NotContains(t, resources, fakeses.IdentityARN(name))

	require.NoError(t, service.DeleteDomain(t.Context(), owner, domain.ID))
	assert.False(t, ses.HasIdentity(name))

	existing := "own." + name
	ses.AddUntaggedIdentity(existing)
	kept, err := service.CreateDomain(t.Context(), owner, existing)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusPending, kept.Status)
	assert.Len(t, kept.Records, 5, "no bounce records for a domain set up outside Omnibase")
	require.NoError(t, service.DeleteDomain(t.Context(), owner, kept.ID))
	assert.True(t, ses.HasIdentity(existing))

	_, err = service.CreateDomain(t.Context(), owner, "not a domain")
	assert.ErrorIs(t, err, backend.InvalidDomainError)

	_, err = service.CreateDomain(t.Context(), owner, name)
	require.NoError(t, err)
	resp, err := h.DeleteTenant(t, client, ownerTenant.ownerID, ownerTenant.id)
	helpers.EnsureOK(t, resp, err, "deleteTenant")
	assert.False(t, ses.HasIdentity(name))
	assert.Equal(t, http.StatusOK, resp.StatusCode)
}
