# SubmitAuthFlowRequest

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Code** | Pointer to **string** |  | [optional] 
**Email** | Pointer to **string** |  | [optional] 
**Identifier** | Pointer to **string** |  | [optional] 
**InitCode** | Pointer to **string** |  | [optional] 
**LookupSecret** | Pointer to **string** |  | [optional] 
**Method** | **string** |  | 
**Password** | Pointer to **string** |  | [optional] 
**Provider** | Pointer to **string** |  | [optional] 
**Token** | Pointer to **string** |  | [optional] 
**TotpCode** | Pointer to **string** |  | [optional] 
**Traits** | Pointer to **map[string]interface{}** |  | [optional] 

## Methods

### NewSubmitAuthFlowRequest

`func NewSubmitAuthFlowRequest(method string, ) *SubmitAuthFlowRequest`

NewSubmitAuthFlowRequest instantiates a new SubmitAuthFlowRequest object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewSubmitAuthFlowRequestWithDefaults

`func NewSubmitAuthFlowRequestWithDefaults() *SubmitAuthFlowRequest`

NewSubmitAuthFlowRequestWithDefaults instantiates a new SubmitAuthFlowRequest object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetCode

`func (o *SubmitAuthFlowRequest) GetCode() string`

GetCode returns the Code field if non-nil, zero value otherwise.

### GetCodeOk

`func (o *SubmitAuthFlowRequest) GetCodeOk() (*string, bool)`

GetCodeOk returns a tuple with the Code field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetCode

`func (o *SubmitAuthFlowRequest) SetCode(v string)`

SetCode sets Code field to given value.

### HasCode

`func (o *SubmitAuthFlowRequest) HasCode() bool`

HasCode returns a boolean if a field has been set.

### GetEmail

`func (o *SubmitAuthFlowRequest) GetEmail() string`

GetEmail returns the Email field if non-nil, zero value otherwise.

### GetEmailOk

`func (o *SubmitAuthFlowRequest) GetEmailOk() (*string, bool)`

GetEmailOk returns a tuple with the Email field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetEmail

`func (o *SubmitAuthFlowRequest) SetEmail(v string)`

SetEmail sets Email field to given value.

### HasEmail

`func (o *SubmitAuthFlowRequest) HasEmail() bool`

HasEmail returns a boolean if a field has been set.

### GetIdentifier

`func (o *SubmitAuthFlowRequest) GetIdentifier() string`

GetIdentifier returns the Identifier field if non-nil, zero value otherwise.

### GetIdentifierOk

`func (o *SubmitAuthFlowRequest) GetIdentifierOk() (*string, bool)`

GetIdentifierOk returns a tuple with the Identifier field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIdentifier

`func (o *SubmitAuthFlowRequest) SetIdentifier(v string)`

SetIdentifier sets Identifier field to given value.

### HasIdentifier

`func (o *SubmitAuthFlowRequest) HasIdentifier() bool`

HasIdentifier returns a boolean if a field has been set.

### GetInitCode

`func (o *SubmitAuthFlowRequest) GetInitCode() string`

GetInitCode returns the InitCode field if non-nil, zero value otherwise.

### GetInitCodeOk

`func (o *SubmitAuthFlowRequest) GetInitCodeOk() (*string, bool)`

GetInitCodeOk returns a tuple with the InitCode field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetInitCode

`func (o *SubmitAuthFlowRequest) SetInitCode(v string)`

SetInitCode sets InitCode field to given value.

### HasInitCode

`func (o *SubmitAuthFlowRequest) HasInitCode() bool`

HasInitCode returns a boolean if a field has been set.

### GetLookupSecret

`func (o *SubmitAuthFlowRequest) GetLookupSecret() string`

GetLookupSecret returns the LookupSecret field if non-nil, zero value otherwise.

### GetLookupSecretOk

`func (o *SubmitAuthFlowRequest) GetLookupSecretOk() (*string, bool)`

GetLookupSecretOk returns a tuple with the LookupSecret field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetLookupSecret

`func (o *SubmitAuthFlowRequest) SetLookupSecret(v string)`

SetLookupSecret sets LookupSecret field to given value.

### HasLookupSecret

`func (o *SubmitAuthFlowRequest) HasLookupSecret() bool`

HasLookupSecret returns a boolean if a field has been set.

### GetMethod

`func (o *SubmitAuthFlowRequest) GetMethod() string`

GetMethod returns the Method field if non-nil, zero value otherwise.

### GetMethodOk

`func (o *SubmitAuthFlowRequest) GetMethodOk() (*string, bool)`

GetMethodOk returns a tuple with the Method field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMethod

`func (o *SubmitAuthFlowRequest) SetMethod(v string)`

SetMethod sets Method field to given value.


### GetPassword

`func (o *SubmitAuthFlowRequest) GetPassword() string`

GetPassword returns the Password field if non-nil, zero value otherwise.

### GetPasswordOk

`func (o *SubmitAuthFlowRequest) GetPasswordOk() (*string, bool)`

GetPasswordOk returns a tuple with the Password field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetPassword

`func (o *SubmitAuthFlowRequest) SetPassword(v string)`

SetPassword sets Password field to given value.

### HasPassword

`func (o *SubmitAuthFlowRequest) HasPassword() bool`

HasPassword returns a boolean if a field has been set.

### GetProvider

`func (o *SubmitAuthFlowRequest) GetProvider() string`

GetProvider returns the Provider field if non-nil, zero value otherwise.

### GetProviderOk

`func (o *SubmitAuthFlowRequest) GetProviderOk() (*string, bool)`

GetProviderOk returns a tuple with the Provider field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetProvider

`func (o *SubmitAuthFlowRequest) SetProvider(v string)`

SetProvider sets Provider field to given value.

### HasProvider

`func (o *SubmitAuthFlowRequest) HasProvider() bool`

HasProvider returns a boolean if a field has been set.

### GetToken

`func (o *SubmitAuthFlowRequest) GetToken() string`

GetToken returns the Token field if non-nil, zero value otherwise.

### GetTokenOk

`func (o *SubmitAuthFlowRequest) GetTokenOk() (*string, bool)`

GetTokenOk returns a tuple with the Token field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetToken

`func (o *SubmitAuthFlowRequest) SetToken(v string)`

SetToken sets Token field to given value.

### HasToken

`func (o *SubmitAuthFlowRequest) HasToken() bool`

HasToken returns a boolean if a field has been set.

### GetTotpCode

`func (o *SubmitAuthFlowRequest) GetTotpCode() string`

GetTotpCode returns the TotpCode field if non-nil, zero value otherwise.

### GetTotpCodeOk

`func (o *SubmitAuthFlowRequest) GetTotpCodeOk() (*string, bool)`

GetTotpCodeOk returns a tuple with the TotpCode field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetTotpCode

`func (o *SubmitAuthFlowRequest) SetTotpCode(v string)`

SetTotpCode sets TotpCode field to given value.

### HasTotpCode

`func (o *SubmitAuthFlowRequest) HasTotpCode() bool`

HasTotpCode returns a boolean if a field has been set.

### GetTraits

`func (o *SubmitAuthFlowRequest) GetTraits() map[string]interface{}`

GetTraits returns the Traits field if non-nil, zero value otherwise.

### GetTraitsOk

`func (o *SubmitAuthFlowRequest) GetTraitsOk() (*map[string]interface{}, bool)`

GetTraitsOk returns a tuple with the Traits field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetTraits

`func (o *SubmitAuthFlowRequest) SetTraits(v map[string]interface{})`

SetTraits sets Traits field to given value.

### HasTraits

`func (o *SubmitAuthFlowRequest) HasTraits() bool`

HasTraits returns a boolean if a field has been set.


[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


