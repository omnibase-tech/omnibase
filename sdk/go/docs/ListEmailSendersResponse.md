# ListEmailSendersResponse

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Senders** | [**[]EmailSender**](EmailSender.md) |  | 

## Methods

### NewListEmailSendersResponse

`func NewListEmailSendersResponse(senders []EmailSender, ) *ListEmailSendersResponse`

NewListEmailSendersResponse instantiates a new ListEmailSendersResponse object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewListEmailSendersResponseWithDefaults

`func NewListEmailSendersResponseWithDefaults() *ListEmailSendersResponse`

NewListEmailSendersResponseWithDefaults instantiates a new ListEmailSendersResponse object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetSenders

`func (o *ListEmailSendersResponse) GetSenders() []EmailSender`

GetSenders returns the Senders field if non-nil, zero value otherwise.

### GetSendersOk

`func (o *ListEmailSendersResponse) GetSendersOk() (*[]EmailSender, bool)`

GetSendersOk returns a tuple with the Senders field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSenders

`func (o *ListEmailSendersResponse) SetSenders(v []EmailSender)`

SetSenders sets Senders field to given value.


### SetSendersNil

`func (o *ListEmailSendersResponse) SetSendersNil(b bool)`

 SetSendersNil sets the value for Senders to be an explicit nil

### UnsetSenders
`func (o *ListEmailSendersResponse) UnsetSenders()`

UnsetSenders ensures that no value is present for Senders, not even an explicit nil

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


