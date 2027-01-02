package email

import (
	"html"
	"net/url"
	"regexp"
	"strings"
)

const (
	redacted = "[redacted]"
	notSaved = "[not saved: it contains a code that couldn't be redacted]"
)

var (
	tagPattern       = regexp.MustCompile(`<[^>]*>`)
	separatorPattern = regexp.MustCompile(`[^a-z0-9]+`)
)

type redactor struct {
	links   []string
	secrets []string
}

func newRedactor(data map[string]any) redactor {
	var r redactor
	for key, value := range data {
		text, ok := value.(string)
		if !ok || text == "" {
			continue
		}
		switch {
		case strings.HasSuffix(key, "_code"), strings.HasSuffix(key, "_token"):
			r.secrets = append(r.secrets, text)
		case strings.HasSuffix(key, "_url") && key != "request_url":
			r.links = append(r.links, text)
			if parsed, err := url.Parse(text); err == nil {
				for _, name := range []string{"code", "token"} {
					if secret := parsed.Query().Get(name); secret != "" {
						r.secrets = append(r.secrets, secret)
					}
				}
			}
		}
	}
	return r
}

func (r redactor) redact(text string) string {
	for _, hidden := range append(append([]string{}, r.links...), r.secrets...) {
		text = strings.ReplaceAll(text, hidden, redacted)
		text = strings.ReplaceAll(text, html.EscapeString(hidden), redacted)
	}
	for _, secret := range r.secrets {
		if contains(text, secret) {
			return notSaved
		}
	}
	return text
}

func contains(text, secret string) bool {
	text = html.UnescapeString(text)
	secret = lettersAndDigits(secret)
	return secret != "" &&
		(strings.Contains(lettersAndDigits(text), secret) ||
			strings.Contains(lettersAndDigits(tagPattern.ReplaceAllString(text, "")), secret))
}

func lettersAndDigits(text string) string {
	return separatorPattern.ReplaceAllString(strings.ToLower(text), "")
}
