# AuthFlowResult

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Continue** | Pointer to [**[]AuthFlowContinue**](AuthFlowContinue.md) |  | [optional] 
**Flow** | Pointer to [**AuthFlow**](AuthFlow.md) |  | [optional] 
**InitCode** | Pointer to **string** |  | [optional] 
**RedirectTo** | Pointer to **string** |  | [optional] 
**Session** | Pointer to [**Session**](Session.md) |  | [optional] 
**SessionToken** | Pointer to **string** |  | [optional] 
**State** | **string** |  | 

## Methods

### NewAuthFlowResult

`func NewAuthFlowResult(state string, ) *AuthFlowResult`

NewAuthFlowResult instantiates a new AuthFlowResult object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewAuthFlowResultWithDefaults

`func NewAuthFlowResultWithDefaults() *AuthFlowResult`

NewAuthFlowResultWithDefaults instantiates a new AuthFlowResult object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetContinue

`func (o *AuthFlowResult) GetContinue() []AuthFlowContinue`

GetContinue returns the Continue field if non-nil, zero value otherwise.

### GetContinueOk

`func (o *AuthFlowResult) GetContinueOk() (*[]AuthFlowContinue, bool)`

GetContinueOk returns a tuple with the Continue field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetContinue

`func (o *AuthFlowResult) SetContinue(v []AuthFlowContinue)`

SetContinue sets Continue field to given value.

### HasContinue

`func (o *AuthFlowResult) HasContinue() bool`

HasContinue returns a boolean if a field has been set.

### SetContinueNil

`func (o *AuthFlowResult) SetContinueNil(b bool)`

 SetContinueNil sets the value for Continue to be an explicit nil

### UnsetContinue
`func (o *AuthFlowResult) UnsetContinue()`

UnsetContinue ensures that no value is present for Continue, not even an explicit nil
### GetFlow

`func (o *AuthFlowResult) GetFlow() AuthFlow`

GetFlow returns the Flow field if non-nil, zero value otherwise.

### GetFlowOk

`func (o *AuthFlowResult) GetFlowOk() (*AuthFlow, bool)`

GetFlowOk returns a tuple with the Flow field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFlow

`func (o *AuthFlowResult) SetFlow(v AuthFlow)`

SetFlow sets Flow field to given value.

### HasFlow

`func (o *AuthFlowResult) HasFlow() bool`

HasFlow returns a boolean if a field has been set.

### GetInitCode

`func (o *AuthFlowResult) GetInitCode() string`

GetInitCode returns the InitCode field if non-nil, zero value otherwise.

### GetInitCodeOk

`func (o *AuthFlowResult) GetInitCodeOk() (*string, bool)`

GetInitCodeOk returns a tuple with the InitCode field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetInitCode

`func (o *AuthFlowResult) SetInitCode(v string)`

SetInitCode sets InitCode field to given value.

### HasInitCode

`func (o *AuthFlowResult) HasInitCode() bool`

HasInitCode returns a boolean if a field has been set.

### GetRedirectTo

`func (o *AuthFlowResult) GetRedirectTo() string`

GetRedirectTo returns the RedirectTo field if non-nil, zero value otherwise.

### GetRedirectToOk

`func (o *AuthFlowResult) GetRedirectToOk() (*string, bool)`

GetRedirectToOk returns a tuple with the RedirectTo field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetRedirectTo

`func (o *AuthFlowResult) SetRedirectTo(v string)`

SetRedirectTo sets RedirectTo field to given value.

### HasRedirectTo

`func (o *AuthFlowResult) HasRedirectTo() bool`

HasRedirectTo returns a boolean if a field has been set.

### GetSession

`func (o *AuthFlowResult) GetSession() Session`

GetSession returns the Session field if non-nil, zero value otherwise.

### GetSessionOk

`func (o *AuthFlowResult) GetSessionOk() (*Session, bool)`

GetSessionOk returns a tuple with the Session field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSession

`func (o *AuthFlowResult) SetSession(v Session)`

SetSession sets Session field to given value.

### HasSession

`func (o *AuthFlowResult) HasSession() bool`

HasSession returns a boolean if a field has been set.

### GetSessionToken

`func (o *AuthFlowResult) GetSessionToken() string`

GetSessionToken returns the SessionToken field if non-nil, zero value otherwise.

### GetSessionTokenOk

`func (o *AuthFlowResult) GetSessionTokenOk() (*string, bool)`

GetSessionTokenOk returns a tuple with the SessionToken field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSessionToken

`func (o *AuthFlowResult) SetSessionToken(v string)`

SetSessionToken sets SessionToken field to given value.

### HasSessionToken

`func (o *AuthFlowResult) HasSessionToken() bool`

HasSessionToken returns a boolean if a field has been set.

### GetState

`func (o *AuthFlowResult) GetState() string`

GetState returns the State field if non-nil, zero value otherwise.

### GetStateOk

`func (o *AuthFlowResult) GetStateOk() (*string, bool)`

GetStateOk returns a tuple with the State field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetState

`func (o *AuthFlowResult) SetState(v string)`

SetState sets State field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


