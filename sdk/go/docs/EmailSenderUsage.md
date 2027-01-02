# EmailSenderUsage

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Bounced** | **int64** |  | 
**Sent** | **int64** |  | 
**SpamComplaints** | **int64** |  | 

## Methods

### NewEmailSenderUsage

`func NewEmailSenderUsage(bounced int64, sent int64, spamComplaints int64, ) *EmailSenderUsage`

NewEmailSenderUsage instantiates a new EmailSenderUsage object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewEmailSenderUsageWithDefaults

`func NewEmailSenderUsageWithDefaults() *EmailSenderUsage`

NewEmailSenderUsageWithDefaults instantiates a new EmailSenderUsage object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetBounced

`func (o *EmailSenderUsage) GetBounced() int64`

GetBounced returns the Bounced field if non-nil, zero value otherwise.

### GetBouncedOk

`func (o *EmailSenderUsage) GetBouncedOk() (*int64, bool)`

GetBouncedOk returns a tuple with the Bounced field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetBounced

`func (o *EmailSenderUsage) SetBounced(v int64)`

SetBounced sets Bounced field to given value.


### GetSent

`func (o *EmailSenderUsage) GetSent() int64`

GetSent returns the Sent field if non-nil, zero value otherwise.

### GetSentOk

`func (o *EmailSenderUsage) GetSentOk() (*int64, bool)`

GetSentOk returns a tuple with the Sent field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSent

`func (o *EmailSenderUsage) SetSent(v int64)`

SetSent sets Sent field to given value.


### GetSpamComplaints

`func (o *EmailSenderUsage) GetSpamComplaints() int64`

GetSpamComplaints returns the SpamComplaints field if non-nil, zero value otherwise.

### GetSpamComplaintsOk

`func (o *EmailSenderUsage) GetSpamComplaintsOk() (*int64, bool)`

GetSpamComplaintsOk returns a tuple with the SpamComplaints field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSpamComplaints

`func (o *EmailSenderUsage) SetSpamComplaints(v int64)`

SetSpamComplaints sets SpamComplaints field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


