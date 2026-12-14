# AuthFlowUI

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Action** | Pointer to **string** |  | [optional] 
**Messages** | Pointer to [**[]UiText**](UiText.md) |  | [optional] 
**Method** | Pointer to **string** |  | [optional] 
**Nodes** | [**[]AuthFlowNode**](AuthFlowNode.md) |  | 

## Methods

### NewAuthFlowUI

`func NewAuthFlowUI(nodes []AuthFlowNode, ) *AuthFlowUI`

NewAuthFlowUI instantiates a new AuthFlowUI object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewAuthFlowUIWithDefaults

`func NewAuthFlowUIWithDefaults() *AuthFlowUI`

NewAuthFlowUIWithDefaults instantiates a new AuthFlowUI object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetAction

`func (o *AuthFlowUI) GetAction() string`

GetAction returns the Action field if non-nil, zero value otherwise.

### GetActionOk

`func (o *AuthFlowUI) GetActionOk() (*string, bool)`

GetActionOk returns a tuple with the Action field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetAction

`func (o *AuthFlowUI) SetAction(v string)`

SetAction sets Action field to given value.

### HasAction

`func (o *AuthFlowUI) HasAction() bool`

HasAction returns a boolean if a field has been set.

### GetMessages

`func (o *AuthFlowUI) GetMessages() []UiText`

GetMessages returns the Messages field if non-nil, zero value otherwise.

### GetMessagesOk

`func (o *AuthFlowUI) GetMessagesOk() (*[]UiText, bool)`

GetMessagesOk returns a tuple with the Messages field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMessages

`func (o *AuthFlowUI) SetMessages(v []UiText)`

SetMessages sets Messages field to given value.

### HasMessages

`func (o *AuthFlowUI) HasMessages() bool`

HasMessages returns a boolean if a field has been set.

### GetMethod

`func (o *AuthFlowUI) GetMethod() string`

GetMethod returns the Method field if non-nil, zero value otherwise.

### GetMethodOk

`func (o *AuthFlowUI) GetMethodOk() (*string, bool)`

GetMethodOk returns a tuple with the Method field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMethod

`func (o *AuthFlowUI) SetMethod(v string)`

SetMethod sets Method field to given value.

### HasMethod

`func (o *AuthFlowUI) HasMethod() bool`

HasMethod returns a boolean if a field has been set.

### GetNodes

`func (o *AuthFlowUI) GetNodes() []AuthFlowNode`

GetNodes returns the Nodes field if non-nil, zero value otherwise.

### GetNodesOk

`func (o *AuthFlowUI) GetNodesOk() (*[]AuthFlowNode, bool)`

GetNodesOk returns a tuple with the Nodes field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetNodes

`func (o *AuthFlowUI) SetNodes(v []AuthFlowNode)`

SetNodes sets Nodes field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


