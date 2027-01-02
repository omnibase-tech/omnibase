package email_test

import (
	"os"
	"testing"

	"api/tests/fakeses"
)

var ses *fakeses.Server

func TestMain(m *testing.M) {
	ses = fakeses.New("test.omnibase")
	for key, value := range map[string]string{
		"SES_ENDPOINT":             ses.URL,
		"SES_REGION":               "us-east-1",
		"SES_ACCESS_KEY":           "test",
		"SES_SECRET_KEY":           "test",
		"SES_CONFIGURATION_SET":    "omnibase",
		"EMAIL_SENDERS_PER_TENANT": "3",
	} {
		os.Setenv(key, value)
	}
	code := m.Run()
	ses.Close()
	os.Exit(code)
}
