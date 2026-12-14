# ExchangeSessionTokenResponse

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Continue** | Pointer to [**[]AuthFlowContinue**](AuthFlowContinue.md) |  | [optional] 
**Session** | [**Session**](Session.md) |  | 
**SessionToken** | **string** |  | 

## Methods

### NewExchangeSessionTokenResponse

`func NewExchangeSessionTokenResponse(session Session, sessionToken string, ) *ExchangeSessionTokenResponse`

NewExchangeSessionTokenResponse instantiates a new ExchangeSessionTokenResponse object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewExchangeSessionTokenResponseWithDefaults

`func NewExchangeSessionTokenResponseWithDefaults() *ExchangeSessionTokenResponse`

NewExchangeSessionTokenResponseWithDefaults instantiates a new ExchangeSessionTokenResponse object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetContinue

`func (o *ExchangeSessionTokenResponse) GetContinue() []AuthFlowContinue`

GetContinue returns the Continue field if non-nil, zero value otherwise.

### GetContinueOk

`func (o *ExchangeSessionTokenResponse) GetContinueOk() (*[]AuthFlowContinue, bool)`

GetContinueOk returns a tuple with the Continue field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetContinue

`func (o *ExchangeSessionTokenResponse) SetContinue(v []AuthFlowContinue)`

SetContinue sets Continue field to given value.

### HasContinue

`func (o *ExchangeSessionTokenResponse) HasContinue() bool`

HasContinue returns a boolean if a field has been set.

### SetContinueNil

`func (o *ExchangeSessionTokenResponse) SetContinueNil(b bool)`

 SetContinueNil sets the value for Continue to be an explicit nil

### UnsetContinue
`func (o *ExchangeSessionTokenResponse) UnsetContinue()`

UnsetContinue ensures that no value is present for Continue, not even an explicit nil
### GetSession

`func (o *ExchangeSessionTokenResponse) GetSession() Session`

GetSession returns the Session field if non-nil, zero value otherwise.

### GetSessionOk

`func (o *ExchangeSessionTokenResponse) GetSessionOk() (*Session, bool)`

GetSessionOk returns a tuple with the Session field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSession

`func (o *ExchangeSessionTokenResponse) SetSession(v Session)`

SetSession sets Session field to given value.


### GetSessionToken

`func (o *ExchangeSessionTokenResponse) GetSessionToken() string`

GetSessionToken returns the SessionToken field if non-nil, zero value otherwise.

### GetSessionTokenOk

`func (o *ExchangeSessionTokenResponse) GetSessionTokenOk() (*string, bool)`

GetSessionTokenOk returns a tuple with the SessionToken field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSessionToken

`func (o *ExchangeSessionTokenResponse) SetSessionToken(v string)`

SetSessionToken sets SessionToken field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


