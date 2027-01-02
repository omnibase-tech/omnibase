package selfhosted

import (
	"context"
	"errors"
	"net"
	"slices"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"

	"api/internal/database/repository"
	"api/internal/services/email_senders/backend"
)

const (
	recordFound   = "found"
	recordMissing = "missing"
	recordUnknown = "unknown"
	lookupTimeout = 10 * time.Second
	spfInclude    = "include:amazonses.com"
)

func mailFromDomain(domain string) string {
	return "bounce." + domain
}

func (b *Backend) checkRecords(ctx context.Context, row repository.EmailDomain, identity *sesv2.GetEmailIdentityOutput) []backend.EmailDNSRecord {
	ctx, cancel := context.WithTimeout(ctx, lookupTimeout)
	defer cancel()

	ownership := backend.EmailDNSRecord{
		Purpose: "ownership", Type: "TXT", Required: true,
		Name: "_omnibase." + row.Domain, Value: "omnibase-verify=" + row.Token,
	}
	ownership.Status = b.txtStatus(ctx, ownership.Name, func(value string) bool {
		return strings.TrimSpace(value) == ownership.Value
	})
	records := []backend.EmailDNSRecord{ownership}

	if identity.DkimAttributes != nil {
		zone := aws.ToString(identity.DkimAttributes.SigningHostedZone)
		if zone == "" {
			zone = defaultDKIMHostedZone
		}
		for _, token := range identity.DkimAttributes.Tokens {
			record := backend.EmailDNSRecord{
				Purpose: "dkim", Type: "CNAME", Required: true,
				Name: token + "._domainkey." + row.Domain, Value: token + "." + zone,
			}
			record.Status = b.txtStatus(ctx, record.Name, func(value string) bool {
				return strings.Contains(value, "p=")
			})
			records = append(records, record)
		}
	}

	if b.manages(identity) {
		mailFrom := mailFromDomain(row.Domain)
		mx := backend.EmailDNSRecord{
			Purpose: "mail_from", Type: "MX", Priority: 10, Required: true,
			Name: mailFrom, Value: "feedback-smtp." + b.region + ".amazonses.com",
		}
		mx.Status = b.mxStatus(ctx, mx.Name, mx.Value)
		spf := backend.EmailDNSRecord{
			Purpose: "spf", Type: "TXT", Required: true, Name: mailFrom, Value: "v=spf1 " + spfInclude + " ~all",
		}
		spf.Status = b.txtStatus(ctx, spf.Name, func(value string) bool {
			return strings.HasPrefix(value, "v=spf1") && strings.Contains(value, spfInclude)
		})
		records = append(records, mx, spf)
	}
	return append(records, b.dmarcRecord(ctx, row.Domain))
}

func (b *Backend) dmarcRecord(ctx context.Context, domain string) backend.EmailDNSRecord {
	record := backend.EmailDNSRecord{
		Purpose: "dmarc", Type: "TXT", Name: "_dmarc." + domain, Value: "v=DMARC1; p=none;", Status: recordMissing,
	}
	for host := domain; strings.Contains(host, "."); _, host, _ = strings.Cut(host, ".") {
		if status := b.txtStatus(ctx, "_dmarc."+host, func(value string) bool {
			return strings.HasPrefix(value, "v=DMARC1")
		}); status != recordMissing {
			record.Status = status
			return record
		}
	}
	return record
}

func (b *Backend) txtStatus(ctx context.Context, name string, matches func(string) bool) string {
	values, err := b.dns.LookupTXT(ctx, name)
	if err != nil {
		return lookupFailure(err)
	}
	if slices.ContainsFunc(values, matches) {
		return recordFound
	}
	return recordMissing
}

func (b *Backend) mxStatus(ctx context.Context, name, want string) string {
	values, err := b.dns.LookupMX(ctx, name)
	if err != nil {
		return lookupFailure(err)
	}
	if len(values) == 1 && strings.EqualFold(strings.TrimSuffix(values[0].Host, "."), want) {
		return recordFound
	}
	return recordMissing
}

func lookupFailure(err error) string {
	var dnsErr *net.DNSError
	if errors.As(err, &dnsErr) && dnsErr.IsNotFound {
		return recordMissing
	}
	return recordUnknown
}
