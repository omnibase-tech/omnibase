# EmailDNSRecord

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Name** | **string** |  | 
**Priority** | Pointer to **int64** |  | [optional] 
**Purpose** | **string** |  | 
**Required** | **bool** |  | 
**Status** | **string** |  | 
**Type** | **string** |  | 
**Value** | **string** |  | 

## Methods

### NewEmailDNSRecord

`func NewEmailDNSRecord(name string, purpose string, required bool, status string, type_ string, value string, ) *EmailDNSRecord`

NewEmailDNSRecord instantiates a new EmailDNSRecord object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewEmailDNSRecordWithDefaults

`func NewEmailDNSRecordWithDefaults() *EmailDNSRecord`

NewEmailDNSRecordWithDefaults instantiates a new EmailDNSRecord object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetName

`func (o *EmailDNSRecord) GetName() string`

GetName returns the Name field if non-nil, zero value otherwise.

### GetNameOk

`func (o *EmailDNSRecord) GetNameOk() (*string, bool)`

GetNameOk returns a tuple with the Name field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetName

`func (o *EmailDNSRecord) SetName(v string)`

SetName sets Name field to given value.


### GetPriority

`func (o *EmailDNSRecord) GetPriority() int64`

GetPriority returns the Priority field if non-nil, zero value otherwise.

### GetPriorityOk

`func (o *EmailDNSRecord) GetPriorityOk() (*int64, bool)`

GetPriorityOk returns a tuple with the Priority field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetPriority

`func (o *EmailDNSRecord) SetPriority(v int64)`

SetPriority sets Priority field to given value.

### HasPriority

`func (o *EmailDNSRecord) HasPriority() bool`

HasPriority returns a boolean if a field has been set.

### GetPurpose

`func (o *EmailDNSRecord) GetPurpose() string`

GetPurpose returns the Purpose field if non-nil, zero value otherwise.

### GetPurposeOk

`func (o *EmailDNSRecord) GetPurposeOk() (*string, bool)`

GetPurposeOk returns a tuple with the Purpose field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetPurpose

`func (o *EmailDNSRecord) SetPurpose(v string)`

SetPurpose sets Purpose field to given value.


### GetRequired

`func (o *EmailDNSRecord) GetRequired() bool`

GetRequired returns the Required field if non-nil, zero value otherwise.

### GetRequiredOk

`func (o *EmailDNSRecord) GetRequiredOk() (*bool, bool)`

GetRequiredOk returns a tuple with the Required field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetRequired

`func (o *EmailDNSRecord) SetRequired(v bool)`

SetRequired sets Required field to given value.


### GetStatus

`func (o *EmailDNSRecord) GetStatus() string`

GetStatus returns the Status field if non-nil, zero value otherwise.

### GetStatusOk

`func (o *EmailDNSRecord) GetStatusOk() (*string, bool)`

GetStatusOk returns a tuple with the Status field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetStatus

`func (o *EmailDNSRecord) SetStatus(v string)`

SetStatus sets Status field to given value.


### GetType

`func (o *EmailDNSRecord) GetType() string`

GetType returns the Type field if non-nil, zero value otherwise.

### GetTypeOk

`func (o *EmailDNSRecord) GetTypeOk() (*string, bool)`

GetTypeOk returns a tuple with the Type field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetType

`func (o *EmailDNSRecord) SetType(v string)`

SetType sets Type field to given value.


### GetValue

`func (o *EmailDNSRecord) GetValue() string`

GetValue returns the Value field if non-nil, zero value otherwise.

### GetValueOk

`func (o *EmailDNSRecord) GetValueOk() (*string, bool)`

GetValueOk returns a tuple with the Value field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetValue

`func (o *EmailDNSRecord) SetValue(v string)`

SetValue sets Value field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


