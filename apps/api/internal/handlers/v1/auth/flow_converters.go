package auth

import (
	"encoding/json"
	"fmt"
	"time"

	kratos "github.com/ory/kratos-client-go"
)

func loginFlowResponse(flow *kratos.LoginFlow) *AuthFlow {
	if flow == nil {
		return nil
	}
	return finishFlow(&AuthFlow{
		ID:                       flow.Id,
		Type:                     string(AuthFlowLogin),
		ExpiresAt:                flow.ExpiresAt,
		IssuedAt:                 flow.IssuedAt,
		RequestURL:               flow.RequestUrl,
		ReturnTo:                 deref(flow.ReturnTo),
		SessionTokenExchangeCode: deref(flow.SessionTokenExchangeCode),
		State:                    flowState(flow.State),
		UI:                       authFlowUI(flow.Ui),
	}, AuthFlowLogin)
}

func registrationFlowResponse(flow *kratos.RegistrationFlow) *AuthFlow {
	if flow == nil {
		return nil
	}
	return finishFlow(&AuthFlow{
		ID:                       flow.Id,
		Type:                     string(AuthFlowRegistration),
		ExpiresAt:                flow.ExpiresAt,
		IssuedAt:                 flow.IssuedAt,
		RequestURL:               flow.RequestUrl,
		ReturnTo:                 deref(flow.ReturnTo),
		SessionTokenExchangeCode: deref(flow.SessionTokenExchangeCode),
		State:                    flowState(flow.State),
		UI:                       authFlowUI(flow.Ui),
	}, AuthFlowRegistration)
}

func recoveryFlowResponse(flow *kratos.RecoveryFlow) *AuthFlow {
	if flow == nil {
		return nil
	}
	return finishFlow(&AuthFlow{
		ID:         flow.Id,
		Type:       string(AuthFlowRecovery),
		ExpiresAt:  flow.ExpiresAt,
		IssuedAt:   flow.IssuedAt,
		RequestURL: flow.RequestUrl,
		ReturnTo:   deref(flow.ReturnTo),
		State:      flowState(flow.State),
		UI:         authFlowUI(flow.Ui),
	}, AuthFlowRecovery)
}

func verificationFlowResponse(flow *kratos.VerificationFlow) *AuthFlow {
	if flow == nil {
		return nil
	}
	expiresAt := time.Time{}
	if flow.ExpiresAt != nil {
		expiresAt = *flow.ExpiresAt
	}
	issuedAt := time.Time{}
	if flow.IssuedAt != nil {
		issuedAt = *flow.IssuedAt
	}
	return finishFlow(&AuthFlow{
		ID:         flow.Id,
		Type:       string(AuthFlowVerification),
		ExpiresAt:  expiresAt,
		IssuedAt:   issuedAt,
		RequestURL: deref(flow.RequestUrl),
		ReturnTo:   deref(flow.ReturnTo),
		State:      flowState(flow.State),
		UI:         authFlowUI(flow.Ui),
	}, AuthFlowVerification)
}

func settingsFlowResponse(flow *kratos.SettingsFlow) *AuthFlow {
	if flow == nil {
		return nil
	}
	return finishFlow(&AuthFlow{
		ID:         flow.Id,
		Type:       string(AuthFlowSettings),
		ExpiresAt:  flow.ExpiresAt,
		IssuedAt:   flow.IssuedAt,
		RequestURL: flow.RequestUrl,
		ReturnTo:   deref(flow.ReturnTo),
		State:      flowState(flow.State),
		UI:         authFlowUI(flow.Ui),
		Identity:   &flow.Identity,
	}, AuthFlowSettings)
}

func authFlowUI(ui kratos.UiContainer) AuthFlowUI {
	nodes := make([]AuthFlowNode, 0, len(ui.Nodes))
	for _, node := range ui.Nodes {
		nodes = append(nodes, AuthFlowNode{
			Type:       node.Type,
			Group:      node.Group,
			Attributes: flattenUIAttributes(node.Attributes),
			Messages:   node.Messages,
			Meta:       node.Meta,
		})
	}

	return AuthFlowUI{
		Action:   ui.Action,
		Method:   ui.Method,
		Nodes:    nodes,
		Messages: ui.Messages,
	}
}

func flattenUIAttributes(attributes kratos.UiNodeAttributes) AuthFlowNodeAttributes {
	raw, err := json.Marshal(attributes)
	if err != nil {
		return AuthFlowNodeAttributes{}
	}

	var typed AuthFlowNodeAttributes
	if err := json.Unmarshal(raw, &typed); err != nil {
		return AuthFlowNodeAttributes{}
	}
	return typed
}

func finishFlow(flow *AuthFlow, flowType AuthFlowType) *AuthFlow {
	flow.UI.Action = flowActionPath(flowType, flow.ID)
	return flow
}

func flowActionPath(flowType AuthFlowType, id string) string {
	if flowType == AuthFlowSettings {
		return fmt.Sprintf("/api/v1/auth/settings/flows/%s", id)
	}
	return fmt.Sprintf("/api/v1/auth/flows/%s/%s", flowType, id)
}

func authFlowContinues(items []kratos.ContinueWith) []AuthFlowContinue {
	continues := make([]AuthFlowContinue, 0, len(items))
	for _, item := range items {
		switch {
		case item.ContinueWithVerificationUi != nil:
			value := item.ContinueWithVerificationUi
			continues = append(continues, AuthFlowContinue{
				Action:  value.Action,
				FlowID:  value.Flow.Id,
				FlowURL: deref(value.Flow.Url),
			})
		case item.ContinueWithRecoveryUi != nil:
			value := item.ContinueWithRecoveryUi
			continues = append(continues, AuthFlowContinue{
				Action:  value.Action,
				FlowID:  value.Flow.Id,
				FlowURL: deref(value.Flow.Url),
			})
		case item.ContinueWithSettingsUi != nil:
			value := item.ContinueWithSettingsUi
			continues = append(continues, AuthFlowContinue{
				Action:  value.Action,
				FlowID:  value.Flow.Id,
				FlowURL: deref(value.Flow.Url),
			})
		case item.ContinueWithRedirectBrowserTo != nil:
			value := item.ContinueWithRedirectBrowserTo
			continues = append(continues, AuthFlowContinue{
				Action:     value.Action,
				RedirectTo: value.RedirectBrowserTo,
			})
		case item.ContinueWithSetOrySessionToken != nil:
			value := item.ContinueWithSetOrySessionToken
			continues = append(continues, AuthFlowContinue{
				Action:       value.Action,
				SessionToken: value.OrySessionToken,
			})
		}
	}
	return continues
}

type errorContinueWith struct {
	Action            string `json:"action"`
	RedirectBrowserTo string `json:"redirect_browser_to"`
	SessionToken      string `json:"session_token"`
	Flow              struct {
		ID  string `json:"id"`
		URL string `json:"url"`
	} `json:"flow"`
}

func continuesFromErrorBody(body []byte) []AuthFlowContinue {
	if len(body) == 0 {
		return nil
	}

	var payload struct {
		Error struct {
			Details struct {
				ContinueWith []errorContinueWith `json:"continue_with"`
			} `json:"details"`
		} `json:"error"`
	}
	if json.Unmarshal(body, &payload) != nil {
		return nil
	}

	items := payload.Error.Details.ContinueWith
	if len(items) == 0 {
		return nil
	}

	continues := make([]AuthFlowContinue, 0, len(items))
	for _, item := range items {
		continues = append(continues, AuthFlowContinue{
			Action:       item.Action,
			FlowID:       item.Flow.ID,
			FlowURL:      item.Flow.URL,
			RedirectTo:   item.RedirectBrowserTo,
			SessionToken: item.SessionToken,
		})
	}
	return continues
}

func deref(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func flowState(value any) string {
	if value == nil {
		return ""
	}
	if state, ok := value.(string); ok {
		return state
	}
	return fmt.Sprint(value)
}
