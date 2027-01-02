package selfhosted

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/mail"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"
	"github.com/aws/aws-sdk-go-v2/service/sesv2/types"
	"github.com/google/uuid"

	"api/internal/services/email_senders/backend"
)

const (
	maxTenantNameLength = 64
	nameHashLength      = 24
)

func tenantName(prefix string, senderID uuid.UUID) string {
	sum := sha256.Sum256([]byte(senderID.String()))
	hash := hex.EncodeToString(sum[:])[:nameHashLength]
	if limit := maxTenantNameLength - nameHashLength - 1; len(prefix) > limit {
		prefix = strings.TrimRight(prefix[:limit], "-")
	}
	return prefix + "-" + hash
}

func (b *Backend) EnsureSender(ctx context.Context, args backend.SenderArgs) (string, error) {
	name := args.SESTenantName
	if name == "" {
		name = tenantName(b.prefix, args.SenderID)
	}

	tenantARN, err := b.createOrGetTenant(ctx, name)
	if err != nil {
		return "", unavailable(err)
	}
	account, _, ok := strings.Cut(tenantARN, ":tenant/")
	if !ok {
		return "", unavailable(fmt.Errorf("unexpected tenant ARN %q", tenantARN))
	}

	identity, err := b.platformIdentity(ctx)
	if err != nil {
		return "", unavailable(err)
	}
	for _, arn := range []string{account + ":identity/" + identity, account + ":configuration-set/" + b.configSet} {
		if err := b.associate(ctx, name, arn); err != nil {
			return "", unavailable(err)
		}
	}
	if _, err := b.ses.PutTenantSuppressionAttributes(ctx, &sesv2.PutTenantSuppressionAttributesInput{
		TenantName:       aws.String(name),
		SuppressionScope: types.SuppressionListScopeTenant,
		SuppressedReasons: []types.SuppressionListReason{
			types.SuppressionListReasonBounce,
			types.SuppressionListReasonComplaint,
		},
	}); err != nil {
		return "", unavailable(err)
	}

	if err := b.syncDomain(ctx, name, account, identity, args.Domain); err != nil {
		return "", unavailable(err)
	}
	return name, nil
}

func (b *Backend) syncDomain(ctx context.Context, name, account, platformIdentity string, domain *backend.DomainRef) error {
	wanted := ""
	if domain != nil && domain.Verified {
		wanted = account + ":identity/" + domain.Name
		if err := b.associate(ctx, name, wanted); err != nil {
			return err
		}
	}

	identities, err := b.tenantIdentities(ctx, name)
	if err != nil {
		return err
	}
	for _, arn := range identities {
		if arn == wanted || arn == account+":identity/"+platformIdentity {
			continue
		}
		if err := b.disassociate(ctx, name, arn); err != nil {
			return err
		}
	}
	return nil
}

func (b *Backend) tenantIdentities(ctx context.Context, name string) ([]string, error) {
	var identities []string
	pages := sesv2.NewListTenantResourcesPaginator(b.ses, &sesv2.ListTenantResourcesInput{TenantName: aws.String(name)})
	for pages.HasMorePages() {
		page, err := pages.NextPage(ctx)
		if err != nil {
			return nil, err
		}
		for _, resource := range page.TenantResources {
			if arn := aws.ToString(resource.ResourceArn); strings.Contains(arn, ":identity/") {
				identities = append(identities, arn)
			}
		}
	}
	return identities, nil
}

func (b *Backend) createOrGetTenant(ctx context.Context, name string) (string, error) {
	created, err := b.ses.CreateTenant(ctx, &sesv2.CreateTenantInput{TenantName: aws.String(name)})
	if err == nil {
		return aws.ToString(created.TenantArn), nil
	}
	if !isAlreadyExists(err) {
		return "", err
	}
	existing, err := b.ses.GetTenant(ctx, &sesv2.GetTenantInput{TenantName: aws.String(name)})
	if err != nil {
		return "", err
	}
	if existing.Tenant == nil {
		return "", errors.New("SES returned no tenant")
	}
	return aws.ToString(existing.Tenant.TenantArn), nil
}

func (b *Backend) platformIdentity(ctx context.Context) (string, error) {
	parsed, err := mail.ParseAddress(b.fromEmail)
	if err != nil {
		return "", fmt.Errorf("SMTP_FROM_EMAIL: %w", err)
	}
	candidates := []string{parsed.Address}
	for host := parsed.Address[strings.LastIndex(parsed.Address, "@")+1:]; strings.Contains(host, "."); _, host, _ = strings.Cut(host, ".") {
		candidates = append(candidates, host)
	}
	for _, candidate := range candidates {
		identity, err := b.ses.GetEmailIdentity(ctx, &sesv2.GetEmailIdentityInput{EmailIdentity: aws.String(candidate)})
		if isNotFound(err) {
			continue
		}
		if err != nil {
			return "", err
		}
		if identity.VerifiedForSendingStatus {
			return candidate, nil
		}
	}
	return "", fmt.Errorf("%s is not verified in SES", parsed.Address)
}

func (b *Backend) associate(ctx context.Context, name, arn string) error {
	_, err := b.ses.CreateTenantResourceAssociation(ctx, &sesv2.CreateTenantResourceAssociationInput{
		TenantName: aws.String(name), ResourceArn: aws.String(arn),
	})
	if err != nil && !isAlreadyExists(err) {
		return err
	}
	return nil
}

func (b *Backend) disassociate(ctx context.Context, name, arn string) error {
	_, err := b.ses.DeleteTenantResourceAssociation(ctx, &sesv2.DeleteTenantResourceAssociationInput{
		TenantName: aws.String(name), ResourceArn: aws.String(arn),
	})
	if err != nil && !isNotFound(err) {
		return err
	}
	return nil
}

func (b *Backend) DeleteSender(ctx context.Context, args backend.SenderArgs) error {
	name := args.SESTenantName
	if name == "" {
		name = tenantName(b.prefix, args.SenderID)
	}
	pages := sesv2.NewListTenantResourcesPaginator(b.ses, &sesv2.ListTenantResourcesInput{TenantName: aws.String(name)})
	var arns []string
	for pages.HasMorePages() {
		page, err := pages.NextPage(ctx)
		if isNotFound(err) {
			return nil
		}
		if err != nil {
			return unavailable(err)
		}
		for _, resource := range page.TenantResources {
			arns = append(arns, aws.ToString(resource.ResourceArn))
		}
	}
	for _, arn := range arns {
		if err := b.disassociate(ctx, name, arn); err != nil {
			return unavailable(err)
		}
	}
	if _, err := b.ses.DeleteTenant(ctx, &sesv2.DeleteTenantInput{TenantName: aws.String(name)}); err != nil && !isNotFound(err) {
		return unavailable(err)
	}
	return nil
}

func unavailable(err error) error {
	return fmt.Errorf("%w: %w", backend.UnavailableError, err)
}

func isNotFound(err error) bool {
	var notFound *types.NotFoundException
	return errors.As(err, &notFound)
}

func isAlreadyExists(err error) bool {
	var exists *types.AlreadyExistsException
	return errors.As(err, &exists)
}
