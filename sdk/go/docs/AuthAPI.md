# \AuthAPI

All URIs are relative to *https://api.omnibase.tech*

Method | HTTP request | Description
------------- | ------------- | -------------
[**CreateAuthFlow**](AuthAPI.md#CreateAuthFlow) | **Post** /api/v1/auth/flows/{type} | Create a native authentication flow
[**CreateSettingsFlow**](AuthAPI.md#CreateSettingsFlow) | **Post** /api/v1/auth/settings/flows | Create a native settings flow
[**CreateUser**](AuthAPI.md#CreateUser) | **Post** /api/v1/auth/users | Create a new user identity
[**ExchangeSessionToken**](AuthAPI.md#ExchangeSessionToken) | **Get** /api/v1/auth/sessions/token-exchange | Exchange session token exchange codes for a session token
[**GetActiveTenant**](AuthAPI.md#GetActiveTenant) | **Get** /api/v1/auth/active-tenant | Get the active tenant for the authenticated user
[**GetAuthError**](AuthAPI.md#GetAuthError) | **Get** /api/v1/auth/errors/{id} | Get a native authentication error flow
[**GetAuthFlow**](AuthAPI.md#GetAuthFlow) | **Get** /api/v1/auth/flows/{type}/{id} | Get a native authentication flow
[**GetIdentity**](AuthAPI.md#GetIdentity) | **Get** /api/v1/auth/identity | Get current identity
[**GetSession**](AuthAPI.md#GetSession) | **Get** /api/v1/auth/session | Get current session
[**GetSettingsFlow**](AuthAPI.md#GetSettingsFlow) | **Get** /api/v1/auth/settings/flows/{id} | Get a native settings flow
[**ListTenants**](AuthAPI.md#ListTenants) | **Get** /api/v1/auth/tenants | List tenants the authenticated user belongs to
[**Logout**](AuthAPI.md#Logout) | **Post** /api/v1/auth/logout | Logout user
[**SubmitAuthFlow**](AuthAPI.md#SubmitAuthFlow) | **Post** /api/v1/auth/flows/{type}/{id} | Submit a native authentication flow
[**SubmitSettingsFlow**](AuthAPI.md#SubmitSettingsFlow) | **Post** /api/v1/auth/settings/flows/{id} | Submit a native settings flow
[**WhoAmI**](AuthAPI.md#WhoAmI) | **Get** /api/v1/auth/whoami | Get authenticated user identity



## CreateAuthFlow

> AuthFlow CreateAuthFlow(ctx, type_).CreateAuthFlowRequest(createAuthFlowRequest).Execute()

Create a native authentication flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	type_ := "type__example" // string | 
	createAuthFlowRequest := *openapiclient.NewCreateAuthFlowRequest() // CreateAuthFlowRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.CreateAuthFlow(context.Background(), type_).CreateAuthFlowRequest(createAuthFlowRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.CreateAuthFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateAuthFlow`: AuthFlow
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.CreateAuthFlow`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**type_** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiCreateAuthFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------

 **createAuthFlowRequest** | [**CreateAuthFlowRequest**](CreateAuthFlowRequest.md) |  | 

### Return type

[**AuthFlow**](AuthFlow.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateSettingsFlow

> AuthFlow CreateSettingsFlow(ctx).CreateAuthFlowRequest(createAuthFlowRequest).Execute()

Create a native settings flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	createAuthFlowRequest := *openapiclient.NewCreateAuthFlowRequest() // CreateAuthFlowRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.CreateSettingsFlow(context.Background()).CreateAuthFlowRequest(createAuthFlowRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.CreateSettingsFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateSettingsFlow`: AuthFlow
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.CreateSettingsFlow`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateSettingsFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **createAuthFlowRequest** | [**CreateAuthFlowRequest**](CreateAuthFlowRequest.md) |  | 

### Return type

[**AuthFlow**](AuthFlow.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateUser

> Identity CreateUser(ctx).CreateUserRequest(createUserRequest).Execute()

Create a new user identity

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	createUserRequest := *openapiclient.NewCreateUserRequest("Email_example", *openapiclient.NewIdentityName("First_example", "Last_example"), "Password_example") // CreateUserRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.CreateUser(context.Background()).CreateUserRequest(createUserRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.CreateUser``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateUser`: Identity
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.CreateUser`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateUserRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **createUserRequest** | [**CreateUserRequest**](CreateUserRequest.md) |  | 

### Return type

[**Identity**](Identity.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ExchangeSessionToken

> ExchangeSessionTokenResponse ExchangeSessionToken(ctx).InitCode(initCode).ReturnToCode(returnToCode).Execute()

Exchange session token exchange codes for a session token

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	initCode := "initCode_example" // string | 
	returnToCode := "returnToCode_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.ExchangeSessionToken(context.Background()).InitCode(initCode).ReturnToCode(returnToCode).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.ExchangeSessionToken``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ExchangeSessionToken`: ExchangeSessionTokenResponse
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.ExchangeSessionToken`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiExchangeSessionTokenRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **initCode** | **string** |  | 
 **returnToCode** | **string** |  | 

### Return type

[**ExchangeSessionTokenResponse**](ExchangeSessionTokenResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetActiveTenant

> ActiveTenantResponse GetActiveTenant(ctx).Execute()

Get the active tenant for the authenticated user

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetActiveTenant(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetActiveTenant``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetActiveTenant`: ActiveTenantResponse
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetActiveTenant`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiGetActiveTenantRequest struct via the builder pattern


### Return type

[**ActiveTenantResponse**](ActiveTenantResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetAuthError

> FlowError GetAuthError(ctx, id).Execute()

Get a native authentication error flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	id := "id_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetAuthError(context.Background(), id).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetAuthError``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetAuthError`: FlowError
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetAuthError`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**id** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiGetAuthErrorRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**FlowError**](FlowError.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetAuthFlow

> AuthFlow GetAuthFlow(ctx, type_, id).Execute()

Get a native authentication flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	type_ := "type__example" // string | 
	id := "id_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetAuthFlow(context.Background(), type_, id).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetAuthFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetAuthFlow`: AuthFlow
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetAuthFlow`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**type_** | **string** |  | 
**id** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiGetAuthFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------



### Return type

[**AuthFlow**](AuthFlow.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetIdentity

> Identity GetIdentity(ctx).Execute()

Get current identity

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetIdentity(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetIdentity``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetIdentity`: Identity
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetIdentity`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiGetIdentityRequest struct via the builder pattern


### Return type

[**Identity**](Identity.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetSession

> SessionResponse GetSession(ctx).Execute()

Get current session

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetSession(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetSession``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetSession`: SessionResponse
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetSession`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiGetSessionRequest struct via the builder pattern


### Return type

[**SessionResponse**](SessionResponse.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetSettingsFlow

> AuthFlow GetSettingsFlow(ctx, id).Execute()

Get a native settings flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	id := "id_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.GetSettingsFlow(context.Background(), id).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.GetSettingsFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetSettingsFlow`: AuthFlow
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.GetSettingsFlow`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**id** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiGetSettingsFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**AuthFlow**](AuthFlow.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ListTenants

> ListTenantsResponse ListTenants(ctx).Execute()

List tenants the authenticated user belongs to

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.ListTenants(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.ListTenants``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ListTenants`: ListTenantsResponse
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.ListTenants`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiListTenantsRequest struct via the builder pattern


### Return type

[**ListTenantsResponse**](ListTenantsResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## Logout

> LogoutResponse Logout(ctx).Cookie(cookie).Execute()

Logout user

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	cookie := "cookie_example" // string |  (optional)

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.Logout(context.Background()).Cookie(cookie).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.Logout``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `Logout`: LogoutResponse
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.Logout`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiLogoutRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **cookie** | **string** |  | 

### Return type

[**LogoutResponse**](LogoutResponse.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## SubmitAuthFlow

> AuthFlowResult SubmitAuthFlow(ctx, type_, id).SubmitAuthFlowRequest(submitAuthFlowRequest).Execute()

Submit a native authentication flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	type_ := "type__example" // string | 
	id := "id_example" // string | 
	submitAuthFlowRequest := *openapiclient.NewSubmitAuthFlowRequest("Method_example") // SubmitAuthFlowRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.SubmitAuthFlow(context.Background(), type_, id).SubmitAuthFlowRequest(submitAuthFlowRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.SubmitAuthFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `SubmitAuthFlow`: AuthFlowResult
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.SubmitAuthFlow`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**type_** | **string** |  | 
**id** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiSubmitAuthFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


 **submitAuthFlowRequest** | [**SubmitAuthFlowRequest**](SubmitAuthFlowRequest.md) |  | 

### Return type

[**AuthFlowResult**](AuthFlowResult.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## SubmitSettingsFlow

> AuthFlowResult SubmitSettingsFlow(ctx, id).SubmitAuthFlowRequest(submitAuthFlowRequest).Execute()

Submit a native settings flow

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {
	id := "id_example" // string | 
	submitAuthFlowRequest := *openapiclient.NewSubmitAuthFlowRequest("Method_example") // SubmitAuthFlowRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.SubmitSettingsFlow(context.Background(), id).SubmitAuthFlowRequest(submitAuthFlowRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.SubmitSettingsFlow``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `SubmitSettingsFlow`: AuthFlowResult
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.SubmitSettingsFlow`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**id** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiSubmitSettingsFlowRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------

 **submitAuthFlowRequest** | [**SubmitAuthFlowRequest**](SubmitAuthFlowRequest.md) |  | 

### Return type

[**AuthFlowResult**](AuthFlowResult.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## WhoAmI

> WhoAmIBody WhoAmI(ctx).Execute()

Get authenticated user identity

### Example

```go
package main

import (
	"context"
	"fmt"
	"os"
	openapiclient "github.com/omnibase-tech/omnibase/sdk/go"
)

func main() {

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.AuthAPI.WhoAmI(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `AuthAPI.WhoAmI``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `WhoAmI`: WhoAmIBody
	fmt.Fprintf(os.Stdout, "Response from `AuthAPI.WhoAmI`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiWhoAmIRequest struct via the builder pattern


### Return type

[**WhoAmIBody**](WhoAmIBody.md)

### Authorization

[CookieAuth](../README.md#CookieAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)

