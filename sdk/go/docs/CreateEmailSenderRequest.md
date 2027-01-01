# CreateEmailSenderRequest

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**DomainId** | Pointer to **string** | Domain to send from. Leave it out to use the project&#39;s address. | [optional] 
**FromEmail** | Pointer to **string** | Address on the sender&#39;s domain. Defaults to the sender&#39;s name at that domain. | [optional] 
**FromName** | Pointer to **string** | Name shown next to the address | [optional] 
**IsDefault** | Pointer to **bool** | Use this sender when a send doesn&#39;t name one | [optional] 
**Name** | **string** |  | 

## Methods

### NewCreateEmailSenderRequest

`func NewCreateEmailSenderRequest(name string, ) *CreateEmailSenderRequest`

NewCreateEmailSenderRequest instantiates a new CreateEmailSenderRequest object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewCreateEmailSenderRequestWithDefaults

`func NewCreateEmailSenderRequestWithDefaults() *CreateEmailSenderRequest`

NewCreateEmailSenderRequestWithDefaults instantiates a new CreateEmailSenderRequest object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetDomainId

`func (o *CreateEmailSenderRequest) GetDomainId() string`

GetDomainId returns the DomainId field if non-nil, zero value otherwise.

### GetDomainIdOk

`func (o *CreateEmailSenderRequest) GetDomainIdOk() (*string, bool)`

GetDomainIdOk returns a tuple with the DomainId field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomainId

`func (o *CreateEmailSenderRequest) SetDomainId(v string)`

SetDomainId sets DomainId field to given value.

### HasDomainId

`func (o *CreateEmailSenderRequest) HasDomainId() bool`

HasDomainId returns a boolean if a field has been set.

### GetFromEmail

`func (o *CreateEmailSenderRequest) GetFromEmail() string`

GetFromEmail returns the FromEmail field if non-nil, zero value otherwise.

### GetFromEmailOk

`func (o *CreateEmailSenderRequest) GetFromEmailOk() (*string, bool)`

GetFromEmailOk returns a tuple with the FromEmail field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromEmail

`func (o *CreateEmailSenderRequest) SetFromEmail(v string)`

SetFromEmail sets FromEmail field to given value.

### HasFromEmail

`func (o *CreateEmailSenderRequest) HasFromEmail() bool`

HasFromEmail returns a boolean if a field has been set.

### GetFromName

`func (o *CreateEmailSenderRequest) GetFromName() string`

GetFromName returns the FromName field if non-nil, zero value otherwise.

### GetFromNameOk

`func (o *CreateEmailSenderRequest) GetFromNameOk() (*string, bool)`

GetFromNameOk returns a tuple with the FromName field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromName

`func (o *CreateEmailSenderRequest) SetFromName(v string)`

SetFromName sets FromName field to given value.

### HasFromName

`func (o *CreateEmailSenderRequest) HasFromName() bool`

HasFromName returns a boolean if a field has been set.

### GetIsDefault

`func (o *CreateEmailSenderRequest) GetIsDefault() bool`

GetIsDefault returns the IsDefault field if non-nil, zero value otherwise.

### GetIsDefaultOk

`func (o *CreateEmailSenderRequest) GetIsDefaultOk() (*bool, bool)`

GetIsDefaultOk returns a tuple with the IsDefault field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIsDefault

`func (o *CreateEmailSenderRequest) SetIsDefault(v bool)`

SetIsDefault sets IsDefault field to given value.

### HasIsDefault

`func (o *CreateEmailSenderRequest) HasIsDefault() bool`

HasIsDefault returns a boolean if a field has been set.

### GetName

`func (o *CreateEmailSenderRequest) GetName() string`

GetName returns the Name field if non-nil, zero value otherwise.

### GetNameOk

`func (o *CreateEmailSenderRequest) GetNameOk() (*string, bool)`

GetNameOk returns a tuple with the Name field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetName

`func (o *CreateEmailSenderRequest) SetName(v string)`

SetName sets Name field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


