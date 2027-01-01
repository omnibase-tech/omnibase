# UpdateEmailSenderRequest

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**DomainId** | Pointer to **string** | Domain to send from. Leave it out to use the project&#39;s address. | [optional] 
**FromEmail** | Pointer to **string** | Address on the sender&#39;s domain. Defaults to the sender&#39;s name at that domain. | [optional] 
**FromName** | Pointer to **string** | Name shown next to the address | [optional] 
**IsDefault** | Pointer to **bool** | Use this sender when a send doesn&#39;t name one | [optional] 

## Methods

### NewUpdateEmailSenderRequest

`func NewUpdateEmailSenderRequest() *UpdateEmailSenderRequest`

NewUpdateEmailSenderRequest instantiates a new UpdateEmailSenderRequest object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewUpdateEmailSenderRequestWithDefaults

`func NewUpdateEmailSenderRequestWithDefaults() *UpdateEmailSenderRequest`

NewUpdateEmailSenderRequestWithDefaults instantiates a new UpdateEmailSenderRequest object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetDomainId

`func (o *UpdateEmailSenderRequest) GetDomainId() string`

GetDomainId returns the DomainId field if non-nil, zero value otherwise.

### GetDomainIdOk

`func (o *UpdateEmailSenderRequest) GetDomainIdOk() (*string, bool)`

GetDomainIdOk returns a tuple with the DomainId field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomainId

`func (o *UpdateEmailSenderRequest) SetDomainId(v string)`

SetDomainId sets DomainId field to given value.

### HasDomainId

`func (o *UpdateEmailSenderRequest) HasDomainId() bool`

HasDomainId returns a boolean if a field has been set.

### GetFromEmail

`func (o *UpdateEmailSenderRequest) GetFromEmail() string`

GetFromEmail returns the FromEmail field if non-nil, zero value otherwise.

### GetFromEmailOk

`func (o *UpdateEmailSenderRequest) GetFromEmailOk() (*string, bool)`

GetFromEmailOk returns a tuple with the FromEmail field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromEmail

`func (o *UpdateEmailSenderRequest) SetFromEmail(v string)`

SetFromEmail sets FromEmail field to given value.

### HasFromEmail

`func (o *UpdateEmailSenderRequest) HasFromEmail() bool`

HasFromEmail returns a boolean if a field has been set.

### GetFromName

`func (o *UpdateEmailSenderRequest) GetFromName() string`

GetFromName returns the FromName field if non-nil, zero value otherwise.

### GetFromNameOk

`func (o *UpdateEmailSenderRequest) GetFromNameOk() (*string, bool)`

GetFromNameOk returns a tuple with the FromName field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromName

`func (o *UpdateEmailSenderRequest) SetFromName(v string)`

SetFromName sets FromName field to given value.

### HasFromName

`func (o *UpdateEmailSenderRequest) HasFromName() bool`

HasFromName returns a boolean if a field has been set.

### GetIsDefault

`func (o *UpdateEmailSenderRequest) GetIsDefault() bool`

GetIsDefault returns the IsDefault field if non-nil, zero value otherwise.

### GetIsDefaultOk

`func (o *UpdateEmailSenderRequest) GetIsDefaultOk() (*bool, bool)`

GetIsDefaultOk returns a tuple with the IsDefault field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIsDefault

`func (o *UpdateEmailSenderRequest) SetIsDefault(v bool)`

SetIsDefault sets IsDefault field to given value.

### HasIsDefault

`func (o *UpdateEmailSenderRequest) HasIsDefault() bool`

HasIsDefault returns a boolean if a field has been set.


[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


