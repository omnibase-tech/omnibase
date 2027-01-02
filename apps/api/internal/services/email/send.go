package email

import (
	"context"
	"fmt"
	"strings"

	"github.com/google/uuid"

	"api/internal/logger"
	"api/internal/services/email_senders"
)

type SendArgs struct {
	Sender   string
	From     string
	To       string
	Subject  string
	HTML     string
	Plain    string
	TenantID uuid.UUID
}

func (s *Service) Send(ctx context.Context, args SendArgs) error {
	logger.Logger.Debug("Sending email", "to", args.To, "subject", args.Subject)

	return s.deliver(ctx, message{
		TenantID: args.TenantID,
		Sender:   args.Sender,
		From:     args.From,
		To:       args.To,
		Subject:  args.Subject,
		HTML:     args.HTML,
		Plain:    args.Plain,
	})
}

func buildMessageMultipart(from, to, subject, htmlBody, plainBody string, extraHeaders ...string) string {
	if plainBody == "" {
		return buildMessage(from, to, subject, htmlBody, extraHeaders...)
	}

	const boundary = "----=_Part_0_omnibase"

	var msg strings.Builder
	writeAddressHeaders(&msg, from, to, subject)
	for _, h := range extraHeaders {
		msg.WriteString(h)
		msg.WriteString("\r\n")
	}
	msg.WriteString("MIME-Version: 1.0\r\n")
	fmt.Fprintf(&msg, "Content-Type: multipart/alternative; boundary=\"%s\"\r\n", boundary)
	msg.WriteString("\r\n")

	fmt.Fprintf(&msg, "--%s\r\n", boundary)
	msg.WriteString("Content-Type: text/plain; charset=UTF-8\r\n\r\n")
	msg.WriteString(plainBody)
	msg.WriteString("\r\n")

	fmt.Fprintf(&msg, "--%s\r\n", boundary)
	msg.WriteString("Content-Type: text/html; charset=UTF-8\r\n\r\n")
	msg.WriteString(htmlBody)
	msg.WriteString("\r\n")

	fmt.Fprintf(&msg, "--%s--\r\n", boundary)
	return msg.String()
}

func writeAddressHeaders(msg *strings.Builder, from, to, subject string) {
	fmt.Fprintf(msg, "From: %s\r\n", email_senders.HeaderValue(from))
	fmt.Fprintf(msg, "To: %s\r\n", email_senders.HeaderValue(to))
	fmt.Fprintf(msg, "Subject: %s\r\n", email_senders.HeaderValue(subject))
}
