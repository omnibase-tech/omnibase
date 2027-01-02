package auth

import (
	"fmt"

	"github.com/danielgtaylor/huma/v2"
	kratos "github.com/ory/kratos-client-go"
)

func loginUpdateBody(body SubmitAuthFlowRequest) (kratos.UpdateLoginFlowBody, error) {
	switch body.Method {
	case "password":
		return kratos.UpdateLoginFlowWithPasswordMethodAsUpdateLoginFlowBody(&kratos.UpdateLoginFlowWithPasswordMethod{
			Identifier: body.Identifier,
			Method:     "password",
			Password:   body.Password,
		}), nil
	case "oidc":
		if body.Provider == "" {
			return kratos.UpdateLoginFlowBody{}, huma.Error400BadRequest("provider is required for oidc login")
		}
		return kratos.UpdateLoginFlowWithOidcMethodAsUpdateLoginFlowBody(&kratos.UpdateLoginFlowWithOidcMethod{
			Method:   "oidc",
			Provider: body.Provider,
		}), nil
	case "totp":
		return kratos.UpdateLoginFlowWithTotpMethodAsUpdateLoginFlowBody(&kratos.UpdateLoginFlowWithTotpMethod{
			Method:   "totp",
			TotpCode: body.TotpCode,
		}), nil
	case "lookup_secret":
		return kratos.UpdateLoginFlowWithLookupSecretMethodAsUpdateLoginFlowBody(&kratos.UpdateLoginFlowWithLookupSecretMethod{
			Method:       "lookup_secret",
			LookupSecret: body.LookupSecret,
		}), nil
	case "code":
		code := body.Code
		return kratos.UpdateLoginFlowWithCodeMethodAsUpdateLoginFlowBody(&kratos.UpdateLoginFlowWithCodeMethod{
			Method: "code",
			Code:   &code,
		}), nil
	default:
		return kratos.UpdateLoginFlowBody{}, huma.Error400BadRequest(fmt.Sprintf("unsupported login method %q", body.Method))
	}
}

func registrationUpdateBody(body SubmitAuthFlowRequest) (kratos.UpdateRegistrationFlowBody, error) {
	switch body.Method {
	case "password":
		return kratos.UpdateRegistrationFlowWithPasswordMethodAsUpdateRegistrationFlowBody(&kratos.UpdateRegistrationFlowWithPasswordMethod{
			Method:   "password",
			Password: body.Password,
			Traits:   body.Traits,
		}), nil
	case "profile":
		return kratos.UpdateRegistrationFlowWithProfileMethodAsUpdateRegistrationFlowBody(&kratos.UpdateRegistrationFlowWithProfileMethod{
			Method: "profile",
			Traits: body.Traits,
		}), nil
	case "oidc":
		if body.Provider == "" {
			return kratos.UpdateRegistrationFlowBody{}, huma.Error400BadRequest("provider is required for oidc registration")
		}
		return kratos.UpdateRegistrationFlowWithOidcMethodAsUpdateRegistrationFlowBody(&kratos.UpdateRegistrationFlowWithOidcMethod{
			Method:   "oidc",
			Provider: body.Provider,
			Traits:   body.Traits,
		}), nil
	default:
		return kratos.UpdateRegistrationFlowBody{}, huma.Error400BadRequest(fmt.Sprintf("unsupported registration method %q", body.Method))
	}
}

func recoveryUpdateBody(body SubmitAuthFlowRequest) (kratos.UpdateRecoveryFlowBody, error) {
	switch body.Method {
	case "link":
		return kratos.UpdateRecoveryFlowWithLinkMethodAsUpdateRecoveryFlowBody(&kratos.UpdateRecoveryFlowWithLinkMethod{
			Method: "link",
			Email:  body.Email,
		}), nil
	case "code":
		update := kratos.UpdateRecoveryFlowWithCodeMethod{Method: "code"}
		if body.Code != "" {
			update.Code = &body.Code
		} else {
			update.Email = &body.Email
		}
		return kratos.UpdateRecoveryFlowWithCodeMethodAsUpdateRecoveryFlowBody(&update), nil
	default:
		return kratos.UpdateRecoveryFlowBody{}, huma.Error400BadRequest(fmt.Sprintf("unsupported recovery method %q", body.Method))
	}
}

func verificationUpdateBody(body SubmitAuthFlowRequest) (kratos.UpdateVerificationFlowBody, error) {
	switch body.Method {
	case "code":
		update := kratos.UpdateVerificationFlowWithCodeMethod{Method: "code"}
		if body.Code != "" {
			update.Code = &body.Code
		} else {
			update.Email = &body.Email
		}
		return kratos.UpdateVerificationFlowWithCodeMethodAsUpdateVerificationFlowBody(&update), nil
	case "link":
		return kratos.UpdateVerificationFlowWithLinkMethodAsUpdateVerificationFlowBody(&kratos.UpdateVerificationFlowWithLinkMethod{
			Method: "link",
			Email:  body.Email,
		}), nil
	default:
		return kratos.UpdateVerificationFlowBody{}, huma.Error400BadRequest(fmt.Sprintf("unsupported verification method %q", body.Method))
	}
}

func settingsUpdateBody(body SubmitAuthFlowRequest) (kratos.UpdateSettingsFlowBody, error) {
	switch body.Method {
	case "profile":
		return kratos.UpdateSettingsFlowWithProfileMethodAsUpdateSettingsFlowBody(&kratos.UpdateSettingsFlowWithProfileMethod{
			Method: "profile",
			Traits: body.Traits,
		}), nil
	case "password":
		return kratos.UpdateSettingsFlowWithPasswordMethodAsUpdateSettingsFlowBody(&kratos.UpdateSettingsFlowWithPasswordMethod{
			Method:   "password",
			Password: body.Password,
		}), nil
	case "totp":
		totpCode := body.TotpCode
		return kratos.UpdateSettingsFlowWithTotpMethodAsUpdateSettingsFlowBody(&kratos.UpdateSettingsFlowWithTotpMethod{
			Method:   "totp",
			TotpCode: &totpCode,
		}), nil
	default:
		return kratos.UpdateSettingsFlowBody{}, huma.Error400BadRequest(fmt.Sprintf("unsupported settings method %q", body.Method))
	}
}
