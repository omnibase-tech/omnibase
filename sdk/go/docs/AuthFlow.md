# AuthFlow

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**ExpiresAt** | **time.Time** |  | 
**Id** | **string** |  | 
**Identity** | Pointer to [**Identity**](Identity.md) |  | [optional] 
**IssuedAt** | **time.Time** |  | 
**RequestUrl** | **string** |  | 
**ReturnTo** | Pointer to **string** |  | [optional] 
**SessionTokenExchangeCode** | Pointer to **string** |  | [optional] 
**State** | **string** |  | 
**Type** | **string** |  | 
**Ui** | [**AuthFlowUI**](AuthFlowUI.md) |  | 

## Methods

### NewAuthFlow

`func NewAuthFlow(expiresAt time.Time, id string, issuedAt time.Time, requestUrl string, state string, type_ string, ui AuthFlowUI, ) *AuthFlow`

NewAuthFlow instantiates a new AuthFlow object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewAuthFlowWithDefaults

`func NewAuthFlowWithDefaults() *AuthFlow`

NewAuthFlowWithDefaults instantiates a new AuthFlow object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetExpiresAt

`func (o *AuthFlow) GetExpiresAt() time.Time`

GetExpiresAt returns the ExpiresAt field if non-nil, zero value otherwise.

### GetExpiresAtOk

`func (o *AuthFlow) GetExpiresAtOk() (*time.Time, bool)`

GetExpiresAtOk returns a tuple with the ExpiresAt field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetExpiresAt

`func (o *AuthFlow) SetExpiresAt(v time.Time)`

SetExpiresAt sets ExpiresAt field to given value.


### GetId

`func (o *AuthFlow) GetId() string`

GetId returns the Id field if non-nil, zero value otherwise.

### GetIdOk

`func (o *AuthFlow) GetIdOk() (*string, bool)`

GetIdOk returns a tuple with the Id field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetId

`func (o *AuthFlow) SetId(v string)`

SetId sets Id field to given value.


### GetIdentity

`func (o *AuthFlow) GetIdentity() Identity`

GetIdentity returns the Identity field if non-nil, zero value otherwise.

### GetIdentityOk

`func (o *AuthFlow) GetIdentityOk() (*Identity, bool)`

GetIdentityOk returns a tuple with the Identity field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIdentity

`func (o *AuthFlow) SetIdentity(v Identity)`

SetIdentity sets Identity field to given value.

### HasIdentity

`func (o *AuthFlow) HasIdentity() bool`

HasIdentity returns a boolean if a field has been set.

### GetIssuedAt

`func (o *AuthFlow) GetIssuedAt() time.Time`

GetIssuedAt returns the IssuedAt field if non-nil, zero value otherwise.

### GetIssuedAtOk

`func (o *AuthFlow) GetIssuedAtOk() (*time.Time, bool)`

GetIssuedAtOk returns a tuple with the IssuedAt field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIssuedAt

`func (o *AuthFlow) SetIssuedAt(v time.Time)`

SetIssuedAt sets IssuedAt field to given value.


### GetRequestUrl

`func (o *AuthFlow) GetRequestUrl() string`

GetRequestUrl returns the RequestUrl field if non-nil, zero value otherwise.

### GetRequestUrlOk

`func (o *AuthFlow) GetRequestUrlOk() (*string, bool)`

GetRequestUrlOk returns a tuple with the RequestUrl field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetRequestUrl

`func (o *AuthFlow) SetRequestUrl(v string)`

SetRequestUrl sets RequestUrl field to given value.


### GetReturnTo

`func (o *AuthFlow) GetReturnTo() string`

GetReturnTo returns the ReturnTo field if non-nil, zero value otherwise.

### GetReturnToOk

`func (o *AuthFlow) GetReturnToOk() (*string, bool)`

GetReturnToOk returns a tuple with the ReturnTo field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetReturnTo

`func (o *AuthFlow) SetReturnTo(v string)`

SetReturnTo sets ReturnTo field to given value.

### HasReturnTo

`func (o *AuthFlow) HasReturnTo() bool`

HasReturnTo returns a boolean if a field has been set.

### GetSessionTokenExchangeCode

`func (o *AuthFlow) GetSessionTokenExchangeCode() string`

GetSessionTokenExchangeCode returns the SessionTokenExchangeCode field if non-nil, zero value otherwise.

### GetSessionTokenExchangeCodeOk

`func (o *AuthFlow) GetSessionTokenExchangeCodeOk() (*string, bool)`

GetSessionTokenExchangeCodeOk returns a tuple with the SessionTokenExchangeCode field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSessionTokenExchangeCode

`func (o *AuthFlow) SetSessionTokenExchangeCode(v string)`

SetSessionTokenExchangeCode sets SessionTokenExchangeCode field to given value.

### HasSessionTokenExchangeCode

`func (o *AuthFlow) HasSessionTokenExchangeCode() bool`

HasSessionTokenExchangeCode returns a boolean if a field has been set.

### GetState

`func (o *AuthFlow) GetState() string`

GetState returns the State field if non-nil, zero value otherwise.

### GetStateOk

`func (o *AuthFlow) GetStateOk() (*string, bool)`

GetStateOk returns a tuple with the State field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetState

`func (o *AuthFlow) SetState(v string)`

SetState sets State field to given value.


### GetType

`func (o *AuthFlow) GetType() string`

GetType returns the Type field if non-nil, zero value otherwise.

### GetTypeOk

`func (o *AuthFlow) GetTypeOk() (*string, bool)`

GetTypeOk returns a tuple with the Type field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetType

`func (o *AuthFlow) SetType(v string)`

SetType sets Type field to given value.


### GetUi

`func (o *AuthFlow) GetUi() AuthFlowUI`

GetUi returns the Ui field if non-nil, zero value otherwise.

### GetUiOk

`func (o *AuthFlow) GetUiOk() (*AuthFlowUI, bool)`

GetUiOk returns a tuple with the Ui field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetUi

`func (o *AuthFlow) SetUi(v AuthFlowUI)`

SetUi sets Ui field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


