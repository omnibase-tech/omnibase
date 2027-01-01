package selfhosted

import (
	"context"
	"errors"
	"fmt"
	"net/mail"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"
	"github.com/aws/aws-sdk-go-v2/service/sesv2/types"

	"api/internal/services/email_senders/backend"
)

func (b *Backend) Send(ctx context.Context, args backend.SendArgs) (string, error) {
	from := args.From
	if from == "" {
		from = b.fromEmail
	}
	parsed, err := mail.ParseAddress(from)
	if err != nil {
		return "", backend.FromNotAllowedError
	}
	if args.FromName != "" {
		parsed.Name = args.FromName
	}

	message := &types.Message{Subject: utf8Content(args.Subject), Body: &types.Body{}}
	if args.HTML != "" {
		message.Body.Html = utf8Content(args.HTML)
	}
	if args.Text != "" {
		message.Body.Text = utf8Content(args.Text)
	}
	sent, err := b.ses.SendEmail(ctx, &sesv2.SendEmailInput{
		TenantName:           aws.String(args.SESTenantName),
		ConfigurationSetName: aws.String(b.configSet),
		FromEmailAddress:     aws.String(parsed.String()),
		Destination:          &types.Destination{ToAddresses: []string{args.To}},
		Content:              &types.EmailContent{Simple: message},
	})
	if err != nil {
		return "", fmt.Errorf("%w: %w", sendFailure(err), err)
	}
	return aws.ToString(sent.MessageId), nil
}

func sendFailure(err error) error {
	var paused *types.SendingPausedException
	var suspended *types.AccountSuspendedException
	if errors.As(err, &paused) || errors.As(err, &suspended) {
		return backend.SendingPausedError
	}
	var rejected *types.MessageRejected
	var invalid *types.BadRequestException
	if errors.As(err, &rejected) || errors.As(err, &invalid) {
		return backend.RejectedError
	}
	return backend.UnavailableError
}

func utf8Content(data string) *types.Content {
	return &types.Content{Data: aws.String(data), Charset: aws.String("UTF-8")}
}
