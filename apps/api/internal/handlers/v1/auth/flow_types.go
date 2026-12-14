package auth

import (
	"time"

	kratos "github.com/ory/kratos-client-go"
)

type AuthFlowType string

const (
	AuthFlowLogin        AuthFlowType = "login"
	AuthFlowRegistration AuthFlowType = "registration"
	AuthFlowRecovery     AuthFlowType = "recovery"
	AuthFlowVerification AuthFlowType = "verification"
	AuthFlowSettings     AuthFlowType = "settings"
)

type AuthFlowState string

const (
	AuthFlowStateFlow     AuthFlowState = "flow"
	AuthFlowStateSession  AuthFlowState = "session"
	AuthFlowStateRedirect AuthFlowState = "redirect"
	AuthFlowStateContinue AuthFlowState = "continue"
)

type AuthFlowNodeAttributes struct {
	NodeType       string         `json:"node_type" required:"true" enum:"input,a,img,script,text"`
	Autocomplete   *string        `json:"autocomplete,omitempty"`
	Disabled       *bool          `json:"disabled,omitempty"`
	Label          *kratos.UiText `json:"label,omitempty"`
	Maxlength      *int64         `json:"maxlength,omitempty"`
	Name           *string        `json:"name,omitempty"`
	Onclick        *string        `json:"onclick,omitempty"`
	OnclickTrigger *string        `json:"onclickTrigger,omitempty"`
	Onload         *string        `json:"onload,omitempty"`
	OnloadTrigger  *string        `json:"onloadTrigger,omitempty"`
	Pattern        *string        `json:"pattern,omitempty"`
	Required       *bool          `json:"required,omitempty"`
	Type           *string        `json:"type,omitempty"`
	Value          any            `json:"value,omitempty"`
	Href           *string        `json:"href,omitempty"`
	Title          *kratos.UiText `json:"title,omitempty"`
	ID             *string        `json:"id,omitempty"`
	Height         *int64         `json:"height,omitempty"`
	Width          *int64         `json:"width,omitempty"`
	Src            *string        `json:"src,omitempty"`
	Async          *bool          `json:"async,omitempty"`
	Crossorigin    *string        `json:"crossorigin,omitempty"`
	Integrity      *string        `json:"integrity,omitempty"`
	Nonce          *string        `json:"nonce,omitempty"`
	Referrerpolicy *string        `json:"referrerpolicy,omitempty"`
	Text           *kratos.UiText `json:"text,omitempty"`
}

type AuthFlowNode struct {
	Type       string                 `json:"type"`
	Group      string                 `json:"group"`
	Attributes AuthFlowNodeAttributes `json:"attributes"`
	Messages   []kratos.UiText        `json:"messages,omitempty" nullable:"false"`
	Meta       kratos.UiNodeMeta      `json:"meta"`
}

type AuthFlowUI struct {
	Action   string          `json:"action,omitempty"`
	Method   string          `json:"method,omitempty"`
	Nodes    []AuthFlowNode  `json:"nodes" nullable:"false"`
	Messages []kratos.UiText `json:"messages,omitempty" nullable:"false"`
}

type AuthFlow struct {
	ID                       string           `json:"id"`
	Type                     string           `json:"type" enum:"login,registration,recovery,verification,settings"`
	ExpiresAt                time.Time        `json:"expires_at"`
	IssuedAt                 time.Time        `json:"issued_at"`
	RequestURL               string           `json:"request_url"`
	ReturnTo                 string           `json:"return_to,omitempty"`
	SessionTokenExchangeCode string           `json:"session_token_exchange_code,omitempty"`
	State                    string           `json:"state"`
	UI                       AuthFlowUI       `json:"ui"`
	Identity                 *kratos.Identity `json:"identity,omitempty"`
}

type AuthFlowContinue struct {
	Action       string `json:"action,omitempty"`
	FlowID       string `json:"flow_id,omitempty"`
	FlowURL      string `json:"flow_url,omitempty"`
	RedirectTo   string `json:"redirect_to,omitempty"`
	SessionToken string `json:"session_token,omitempty"`
}

type AuthFlowResult struct {
	State        AuthFlowState      `json:"state" enum:"flow,session,redirect,continue"`
	Flow         *AuthFlow          `json:"flow,omitempty"`
	SessionToken string             `json:"session_token,omitempty"`
	Session      *kratos.Session    `json:"session,omitempty"`
	RedirectTo   string             `json:"redirect_to,omitempty"`
	Continue     []AuthFlowContinue `json:"continue,omitempty"`
	InitCode     string             `json:"init_code,omitempty"`
}
