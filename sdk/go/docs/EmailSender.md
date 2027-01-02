# EmailSender

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Address** | **NullableString** | The address this sender uses now. Empty while it uses the project&#39;s address. | 
**CreatedAt** | **time.Time** |  | 
**Domain** | **NullableString** |  | 
**DomainId** | **NullableString** |  | 
**DomainStatus** | **NullableString** |  | 
**FromEmail** | **NullableString** |  | 
**FromName** | **string** |  | 
**Id** | **string** |  | 
**IsDefault** | **bool** |  | 
**Name** | **string** |  | 
**Status** | **string** |  | 

## Methods

### NewEmailSender

`func NewEmailSender(address NullableString, createdAt time.Time, domain NullableString, domainId NullableString, domainStatus NullableString, fromEmail NullableString, fromName string, id string, isDefault bool, name string, status string, ) *EmailSender`

NewEmailSender instantiates a new EmailSender object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewEmailSenderWithDefaults

`func NewEmailSenderWithDefaults() *EmailSender`

NewEmailSenderWithDefaults instantiates a new EmailSender object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetAddress

`func (o *EmailSender) GetAddress() string`

GetAddress returns the Address field if non-nil, zero value otherwise.

### GetAddressOk

`func (o *EmailSender) GetAddressOk() (*string, bool)`

GetAddressOk returns a tuple with the Address field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetAddress

`func (o *EmailSender) SetAddress(v string)`

SetAddress sets Address field to given value.


### SetAddressNil

`func (o *EmailSender) SetAddressNil(b bool)`

 SetAddressNil sets the value for Address to be an explicit nil

### UnsetAddress
`func (o *EmailSender) UnsetAddress()`

UnsetAddress ensures that no value is present for Address, not even an explicit nil
### GetCreatedAt

`func (o *EmailSender) GetCreatedAt() time.Time`

GetCreatedAt returns the CreatedAt field if non-nil, zero value otherwise.

### GetCreatedAtOk

`func (o *EmailSender) GetCreatedAtOk() (*time.Time, bool)`

GetCreatedAtOk returns a tuple with the CreatedAt field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetCreatedAt

`func (o *EmailSender) SetCreatedAt(v time.Time)`

SetCreatedAt sets CreatedAt field to given value.


### GetDomain

`func (o *EmailSender) GetDomain() string`

GetDomain returns the Domain field if non-nil, zero value otherwise.

### GetDomainOk

`func (o *EmailSender) GetDomainOk() (*string, bool)`

GetDomainOk returns a tuple with the Domain field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomain

`func (o *EmailSender) SetDomain(v string)`

SetDomain sets Domain field to given value.


### SetDomainNil

`func (o *EmailSender) SetDomainNil(b bool)`

 SetDomainNil sets the value for Domain to be an explicit nil

### UnsetDomain
`func (o *EmailSender) UnsetDomain()`

UnsetDomain ensures that no value is present for Domain, not even an explicit nil
### GetDomainId

`func (o *EmailSender) GetDomainId() string`

GetDomainId returns the DomainId field if non-nil, zero value otherwise.

### GetDomainIdOk

`func (o *EmailSender) GetDomainIdOk() (*string, bool)`

GetDomainIdOk returns a tuple with the DomainId field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomainId

`func (o *EmailSender) SetDomainId(v string)`

SetDomainId sets DomainId field to given value.


### SetDomainIdNil

`func (o *EmailSender) SetDomainIdNil(b bool)`

 SetDomainIdNil sets the value for DomainId to be an explicit nil

### UnsetDomainId
`func (o *EmailSender) UnsetDomainId()`

UnsetDomainId ensures that no value is present for DomainId, not even an explicit nil
### GetDomainStatus

`func (o *EmailSender) GetDomainStatus() string`

GetDomainStatus returns the DomainStatus field if non-nil, zero value otherwise.

### GetDomainStatusOk

`func (o *EmailSender) GetDomainStatusOk() (*string, bool)`

GetDomainStatusOk returns a tuple with the DomainStatus field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomainStatus

`func (o *EmailSender) SetDomainStatus(v string)`

SetDomainStatus sets DomainStatus field to given value.


### SetDomainStatusNil

`func (o *EmailSender) SetDomainStatusNil(b bool)`

 SetDomainStatusNil sets the value for DomainStatus to be an explicit nil

### UnsetDomainStatus
`func (o *EmailSender) UnsetDomainStatus()`

UnsetDomainStatus ensures that no value is present for DomainStatus, not even an explicit nil
### GetFromEmail

`func (o *EmailSender) GetFromEmail() string`

GetFromEmail returns the FromEmail field if non-nil, zero value otherwise.

### GetFromEmailOk

`func (o *EmailSender) GetFromEmailOk() (*string, bool)`

GetFromEmailOk returns a tuple with the FromEmail field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromEmail

`func (o *EmailSender) SetFromEmail(v string)`

SetFromEmail sets FromEmail field to given value.


### SetFromEmailNil

`func (o *EmailSender) SetFromEmailNil(b bool)`

 SetFromEmailNil sets the value for FromEmail to be an explicit nil

### UnsetFromEmail
`func (o *EmailSender) UnsetFromEmail()`

UnsetFromEmail ensures that no value is present for FromEmail, not even an explicit nil
### GetFromName

`func (o *EmailSender) GetFromName() string`

GetFromName returns the FromName field if non-nil, zero value otherwise.

### GetFromNameOk

`func (o *EmailSender) GetFromNameOk() (*string, bool)`

GetFromNameOk returns a tuple with the FromName field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetFromName

`func (o *EmailSender) SetFromName(v string)`

SetFromName sets FromName field to given value.


### GetId

`func (o *EmailSender) GetId() string`

GetId returns the Id field if non-nil, zero value otherwise.

### GetIdOk

`func (o *EmailSender) GetIdOk() (*string, bool)`

GetIdOk returns a tuple with the Id field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetId

`func (o *EmailSender) SetId(v string)`

SetId sets Id field to given value.


### GetIsDefault

`func (o *EmailSender) GetIsDefault() bool`

GetIsDefault returns the IsDefault field if non-nil, zero value otherwise.

### GetIsDefaultOk

`func (o *EmailSender) GetIsDefaultOk() (*bool, bool)`

GetIsDefaultOk returns a tuple with the IsDefault field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIsDefault

`func (o *EmailSender) SetIsDefault(v bool)`

SetIsDefault sets IsDefault field to given value.


### GetName

`func (o *EmailSender) GetName() string`

GetName returns the Name field if non-nil, zero value otherwise.

### GetNameOk

`func (o *EmailSender) GetNameOk() (*string, bool)`

GetNameOk returns a tuple with the Name field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetName

`func (o *EmailSender) SetName(v string)`

SetName sets Name field to given value.


### GetStatus

`func (o *EmailSender) GetStatus() string`

GetStatus returns the Status field if non-nil, zero value otherwise.

### GetStatusOk

`func (o *EmailSender) GetStatusOk() (*string, bool)`

GetStatusOk returns a tuple with the Status field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetStatus

`func (o *EmailSender) SetStatus(v string)`

SetStatus sets Status field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


