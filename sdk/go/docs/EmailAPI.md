# \EmailAPI

All URIs are relative to *https://api.omnibase.tech*

Method | HTTP request | Description
------------- | ------------- | -------------
[**CheckEmailDomain**](EmailAPI.md#CheckEmailDomain) | **Post** /api/v1/email/domains/{domain_id}/check | Check an email domain&#39;s DNS records now
[**CreateEmailDomain**](EmailAPI.md#CreateEmailDomain) | **Post** /api/v1/email/domains | Add an email domain
[**CreateEmailSender**](EmailAPI.md#CreateEmailSender) | **Post** /api/v1/email/senders | Create an email sender
[**CreateOrUpdateEmailTemplate**](EmailAPI.md#CreateOrUpdateEmailTemplate) | **Post** /api/v1/email/templates | Create or update email template
[**CreateOrUpdateSystemEmailTemplate**](EmailAPI.md#CreateOrUpdateSystemEmailTemplate) | **Post** /api/v1/email/system-templates | Create or update a system email template
[**DeleteEmailDomain**](EmailAPI.md#DeleteEmailDomain) | **Delete** /api/v1/email/domains/{domain_id} | Delete an email domain
[**DeleteEmailSender**](EmailAPI.md#DeleteEmailSender) | **Delete** /api/v1/email/senders/{sender_id} | Delete an email sender
[**DeleteEmailTemplate**](EmailAPI.md#DeleteEmailTemplate) | **Delete** /api/v1/email/templates/{type} | Delete email template
[**DeleteSystemEmailTemplate**](EmailAPI.md#DeleteSystemEmailTemplate) | **Delete** /api/v1/email/system-templates/{name} | Delete a system email template
[**GetEmailDomain**](EmailAPI.md#GetEmailDomain) | **Get** /api/v1/email/domains/{domain_id} | Get an email domain
[**GetEmailSenderUsage**](EmailAPI.md#GetEmailSenderUsage) | **Get** /api/v1/email/senders/{sender_id}/usage | Get sent, bounced and complaint counts for a sender
[**GetEmailTemplates**](EmailAPI.md#GetEmailTemplates) | **Get** /api/v1/email/templates | Get all email templates
[**GetSystemEmailTemplates**](EmailAPI.md#GetSystemEmailTemplates) | **Get** /api/v1/email/system-templates | Get all system email templates
[**ListEmailDomains**](EmailAPI.md#ListEmailDomains) | **Get** /api/v1/email/domains | List email domains
[**ListEmailSenders**](EmailAPI.md#ListEmailSenders) | **Get** /api/v1/email/senders | List email senders
[**SendEmail**](EmailAPI.md#SendEmail) | **Post** /api/v1/email/send | Send an email using an app template
[**SendEmailHTML**](EmailAPI.md#SendEmailHTML) | **Post** /api/v1/email/send/html | Send a raw HTML email
[**ServeEmailTemplate**](EmailAPI.md#ServeEmailTemplate) | **Get** /api/v1/email/templates/{template_name}/{type} | Serve an email template file
[**ServeSystemEmailTemplate**](EmailAPI.md#ServeSystemEmailTemplate) | **Get** /api/v1/email/system-templates/{name}/{type} | Serve a system email template file
[**UpdateEmailSender**](EmailAPI.md#UpdateEmailSender) | **Put** /api/v1/email/senders/{sender_id} | Update an email sender



## CheckEmailDomain

> EmailDomain CheckEmailDomain(ctx, domainId).Execute()

Check an email domain's DNS records now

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
	domainId := "domainId_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.CheckEmailDomain(context.Background(), domainId).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.CheckEmailDomain``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CheckEmailDomain`: EmailDomain
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.CheckEmailDomain`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**domainId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiCheckEmailDomainRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**EmailDomain**](EmailDomain.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateEmailDomain

> EmailDomain CreateEmailDomain(ctx).CreateEmailDomainRequest(createEmailDomainRequest).Execute()

Add an email domain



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
	createEmailDomainRequest := *openapiclient.NewCreateEmailDomainRequest("Domain_example") // CreateEmailDomainRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.CreateEmailDomain(context.Background()).CreateEmailDomainRequest(createEmailDomainRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.CreateEmailDomain``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateEmailDomain`: EmailDomain
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.CreateEmailDomain`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateEmailDomainRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **createEmailDomainRequest** | [**CreateEmailDomainRequest**](CreateEmailDomainRequest.md) |  | 

### Return type

[**EmailDomain**](EmailDomain.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateEmailSender

> EmailSender CreateEmailSender(ctx).CreateEmailSenderRequest(createEmailSenderRequest).Execute()

Create an email sender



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
	createEmailSenderRequest := *openapiclient.NewCreateEmailSenderRequest("Name_example") // CreateEmailSenderRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.CreateEmailSender(context.Background()).CreateEmailSenderRequest(createEmailSenderRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.CreateEmailSender``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateEmailSender`: EmailSender
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.CreateEmailSender`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateEmailSenderRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **createEmailSenderRequest** | [**CreateEmailSenderRequest**](CreateEmailSenderRequest.md) |  | 

### Return type

[**EmailSender**](EmailSender.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateOrUpdateEmailTemplate

> UpsertTemplateResponse CreateOrUpdateEmailTemplate(ctx).UpsertTemplateRequest(upsertTemplateRequest).Execute()

Create or update email template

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
	upsertTemplateRequest := *openapiclient.NewUpsertTemplateRequest("HtmlBody_example", "Subject_example", "Type_example") // UpsertTemplateRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.CreateOrUpdateEmailTemplate(context.Background()).UpsertTemplateRequest(upsertTemplateRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.CreateOrUpdateEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateOrUpdateEmailTemplate`: UpsertTemplateResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.CreateOrUpdateEmailTemplate`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateOrUpdateEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **upsertTemplateRequest** | [**UpsertTemplateRequest**](UpsertTemplateRequest.md) |  | 

### Return type

[**UpsertTemplateResponse**](UpsertTemplateResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## CreateOrUpdateSystemEmailTemplate

> UpsertSystemTemplateResponse CreateOrUpdateSystemEmailTemplate(ctx).UpsertSystemTemplateRequest(upsertSystemTemplateRequest).Execute()

Create or update a system email template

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
	upsertSystemTemplateRequest := *openapiclient.NewUpsertSystemTemplateRequest("HtmlBody_example", "Name_example", "Subject_example") // UpsertSystemTemplateRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.CreateOrUpdateSystemEmailTemplate(context.Background()).UpsertSystemTemplateRequest(upsertSystemTemplateRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.CreateOrUpdateSystemEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `CreateOrUpdateSystemEmailTemplate`: UpsertSystemTemplateResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.CreateOrUpdateSystemEmailTemplate`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiCreateOrUpdateSystemEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **upsertSystemTemplateRequest** | [**UpsertSystemTemplateRequest**](UpsertSystemTemplateRequest.md) |  | 

### Return type

[**UpsertSystemTemplateResponse**](UpsertSystemTemplateResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## DeleteEmailDomain

> DeleteEmailDomainResponse DeleteEmailDomain(ctx, domainId).Execute()

Delete an email domain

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
	domainId := "domainId_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.DeleteEmailDomain(context.Background(), domainId).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.DeleteEmailDomain``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `DeleteEmailDomain`: DeleteEmailDomainResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.DeleteEmailDomain`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**domainId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiDeleteEmailDomainRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**DeleteEmailDomainResponse**](DeleteEmailDomainResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## DeleteEmailSender

> DeleteEmailSenderResponse DeleteEmailSender(ctx, senderId).Execute()

Delete an email sender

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
	senderId := "senderId_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.DeleteEmailSender(context.Background(), senderId).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.DeleteEmailSender``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `DeleteEmailSender`: DeleteEmailSenderResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.DeleteEmailSender`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**senderId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiDeleteEmailSenderRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**DeleteEmailSenderResponse**](DeleteEmailSenderResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## DeleteEmailTemplate

> DeleteTemplateResponse DeleteEmailTemplate(ctx, type_).Execute()

Delete email template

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

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.DeleteEmailTemplate(context.Background(), type_).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.DeleteEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `DeleteEmailTemplate`: DeleteTemplateResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.DeleteEmailTemplate`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**type_** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiDeleteEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**DeleteTemplateResponse**](DeleteTemplateResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## DeleteSystemEmailTemplate

> DeleteSystemTemplateResponse DeleteSystemEmailTemplate(ctx, name).Execute()

Delete a system email template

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
	name := "name_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.DeleteSystemEmailTemplate(context.Background(), name).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.DeleteSystemEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `DeleteSystemEmailTemplate`: DeleteSystemTemplateResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.DeleteSystemEmailTemplate`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**name** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiDeleteSystemEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**DeleteSystemTemplateResponse**](DeleteSystemTemplateResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetEmailDomain

> EmailDomain GetEmailDomain(ctx, domainId).Execute()

Get an email domain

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
	domainId := "domainId_example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.GetEmailDomain(context.Background(), domainId).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.GetEmailDomain``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetEmailDomain`: EmailDomain
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.GetEmailDomain`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**domainId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiGetEmailDomainRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------


### Return type

[**EmailDomain**](EmailDomain.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetEmailSenderUsage

> EmailSenderUsage GetEmailSenderUsage(ctx, senderId).Days(days).Execute()

Get sent, bounced and complaint counts for a sender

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
	senderId := "senderId_example" // string | 
	days := int64(789) // int64 |  (optional) (default to 30)

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.GetEmailSenderUsage(context.Background(), senderId).Days(days).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.GetEmailSenderUsage``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetEmailSenderUsage`: EmailSenderUsage
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.GetEmailSenderUsage`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**senderId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiGetEmailSenderUsageRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------

 **days** | **int64** |  | [default to 30]

### Return type

[**EmailSenderUsage**](EmailSenderUsage.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetEmailTemplates

> ListTemplatesResponse GetEmailTemplates(ctx).Execute()

Get all email templates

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
	resp, r, err := apiClient.EmailAPI.GetEmailTemplates(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.GetEmailTemplates``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetEmailTemplates`: ListTemplatesResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.GetEmailTemplates`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiGetEmailTemplatesRequest struct via the builder pattern


### Return type

[**ListTemplatesResponse**](ListTemplatesResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## GetSystemEmailTemplates

> ListSystemTemplatesResponse GetSystemEmailTemplates(ctx).Execute()

Get all system email templates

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
	resp, r, err := apiClient.EmailAPI.GetSystemEmailTemplates(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.GetSystemEmailTemplates``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `GetSystemEmailTemplates`: ListSystemTemplatesResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.GetSystemEmailTemplates`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiGetSystemEmailTemplatesRequest struct via the builder pattern


### Return type

[**ListSystemTemplatesResponse**](ListSystemTemplatesResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ListEmailDomains

> ListEmailDomainsResponse ListEmailDomains(ctx).Execute()

List email domains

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
	resp, r, err := apiClient.EmailAPI.ListEmailDomains(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.ListEmailDomains``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ListEmailDomains`: ListEmailDomainsResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.ListEmailDomains`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiListEmailDomainsRequest struct via the builder pattern


### Return type

[**ListEmailDomainsResponse**](ListEmailDomainsResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ListEmailSenders

> ListEmailSendersResponse ListEmailSenders(ctx).Execute()

List email senders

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
	resp, r, err := apiClient.EmailAPI.ListEmailSenders(context.Background()).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.ListEmailSenders``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ListEmailSenders`: ListEmailSendersResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.ListEmailSenders`: %v\n", resp)
}
```

### Path Parameters

This endpoint does not need any parameter.

### Other Parameters

Other parameters are passed through a pointer to a apiListEmailSendersRequest struct via the builder pattern


### Return type

[**ListEmailSendersResponse**](ListEmailSendersResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## SendEmail

> SendResponse SendEmail(ctx).SendTemplateRequest(sendTemplateRequest).Execute()

Send an email using an app template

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
	sendTemplateRequest := *openapiclient.NewSendTemplateRequest("TemplateType_example", "To_example") // SendTemplateRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.SendEmail(context.Background()).SendTemplateRequest(sendTemplateRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.SendEmail``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `SendEmail`: SendResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.SendEmail`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiSendEmailRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **sendTemplateRequest** | [**SendTemplateRequest**](SendTemplateRequest.md) |  | 

### Return type

[**SendResponse**](SendResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## SendEmailHTML

> SendResponse SendEmailHTML(ctx).SendHTMLRequest(sendHTMLRequest).Execute()

Send a raw HTML email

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
	sendHTMLRequest := *openapiclient.NewSendHTMLRequest("Body_example", "Subject_example", "To_example") // SendHTMLRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.SendEmailHTML(context.Background()).SendHTMLRequest(sendHTMLRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.SendEmailHTML``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `SendEmailHTML`: SendResponse
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.SendEmailHTML`: %v\n", resp)
}
```

### Path Parameters



### Other Parameters

Other parameters are passed through a pointer to a apiSendEmailHTMLRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **sendHTMLRequest** | [**SendHTMLRequest**](SendHTMLRequest.md) |  | 

### Return type

[**SendResponse**](SendResponse.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ServeEmailTemplate

> string ServeEmailTemplate(ctx, templateName, type_).Execute()

Serve an email template file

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
	templateName := "templateName_example" // string | 
	type_ := "type__example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.ServeEmailTemplate(context.Background(), templateName, type_).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.ServeEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ServeEmailTemplate`: string
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.ServeEmailTemplate`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**templateName** | **string** |  | 
**type_** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiServeEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------



### Return type

**string**

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## ServeSystemEmailTemplate

> string ServeSystemEmailTemplate(ctx, name, type_).Execute()

Serve a system email template file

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
	name := "name_example" // string | 
	type_ := "type__example" // string | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.ServeSystemEmailTemplate(context.Background(), name, type_).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.ServeSystemEmailTemplate``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `ServeSystemEmailTemplate`: string
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.ServeSystemEmailTemplate`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**name** | **string** |  | 
**type_** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiServeSystemEmailTemplateRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------



### Return type

**string**

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)


## UpdateEmailSender

> EmailSender UpdateEmailSender(ctx, senderId).UpdateEmailSenderRequest(updateEmailSenderRequest).Execute()

Update an email sender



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
	senderId := "senderId_example" // string | 
	updateEmailSenderRequest := *openapiclient.NewUpdateEmailSenderRequest() // UpdateEmailSenderRequest | 

	configuration := openapiclient.NewConfiguration()
	apiClient := openapiclient.NewAPIClient(configuration)
	resp, r, err := apiClient.EmailAPI.UpdateEmailSender(context.Background(), senderId).UpdateEmailSenderRequest(updateEmailSenderRequest).Execute()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error when calling `EmailAPI.UpdateEmailSender``: %v\n", err)
		fmt.Fprintf(os.Stderr, "Full HTTP response: %v\n", r)
	}
	// response from `UpdateEmailSender`: EmailSender
	fmt.Fprintf(os.Stdout, "Response from `EmailAPI.UpdateEmailSender`: %v\n", resp)
}
```

### Path Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
**ctx** | **context.Context** | context for authentication, logging, cancellation, deadlines, tracing, etc.
**senderId** | **string** |  | 

### Other Parameters

Other parameters are passed through a pointer to a apiUpdateEmailSenderRequest struct via the builder pattern


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------

 **updateEmailSenderRequest** | [**UpdateEmailSenderRequest**](UpdateEmailSenderRequest.md) |  | 

### Return type

[**EmailSender**](EmailSender.md)

### Authorization

[ServiceKeyAuth](../README.md#ServiceKeyAuth), [CookieAuth](../README.md#CookieAuth), [AppKeyAuth](../README.md#AppKeyAuth), [SessionTokenAuth](../README.md#SessionTokenAuth)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json, application/problem+json

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints)
[[Back to Model list]](../README.md#documentation-for-models)
[[Back to README]](../README.md)

