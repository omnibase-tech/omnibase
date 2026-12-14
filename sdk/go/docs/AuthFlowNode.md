# AuthFlowNode

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Attributes** | [**AuthFlowNodeAttributes**](AuthFlowNodeAttributes.md) |  | 
**Group** | **string** |  | 
**Messages** | Pointer to [**[]UiText**](UiText.md) |  | [optional] 
**Meta** | [**UiNodeMeta**](UiNodeMeta.md) |  | 
**Type** | **string** |  | 

## Methods

### NewAuthFlowNode

`func NewAuthFlowNode(attributes AuthFlowNodeAttributes, group string, meta UiNodeMeta, type_ string, ) *AuthFlowNode`

NewAuthFlowNode instantiates a new AuthFlowNode object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewAuthFlowNodeWithDefaults

`func NewAuthFlowNodeWithDefaults() *AuthFlowNode`

NewAuthFlowNodeWithDefaults instantiates a new AuthFlowNode object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetAttributes

`func (o *AuthFlowNode) GetAttributes() AuthFlowNodeAttributes`

GetAttributes returns the Attributes field if non-nil, zero value otherwise.

### GetAttributesOk

`func (o *AuthFlowNode) GetAttributesOk() (*AuthFlowNodeAttributes, bool)`

GetAttributesOk returns a tuple with the Attributes field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetAttributes

`func (o *AuthFlowNode) SetAttributes(v AuthFlowNodeAttributes)`

SetAttributes sets Attributes field to given value.


### GetGroup

`func (o *AuthFlowNode) GetGroup() string`

GetGroup returns the Group field if non-nil, zero value otherwise.

### GetGroupOk

`func (o *AuthFlowNode) GetGroupOk() (*string, bool)`

GetGroupOk returns a tuple with the Group field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetGroup

`func (o *AuthFlowNode) SetGroup(v string)`

SetGroup sets Group field to given value.


### GetMessages

`func (o *AuthFlowNode) GetMessages() []UiText`

GetMessages returns the Messages field if non-nil, zero value otherwise.

### GetMessagesOk

`func (o *AuthFlowNode) GetMessagesOk() (*[]UiText, bool)`

GetMessagesOk returns a tuple with the Messages field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMessages

`func (o *AuthFlowNode) SetMessages(v []UiText)`

SetMessages sets Messages field to given value.

### HasMessages

`func (o *AuthFlowNode) HasMessages() bool`

HasMessages returns a boolean if a field has been set.

### GetMeta

`func (o *AuthFlowNode) GetMeta() UiNodeMeta`

GetMeta returns the Meta field if non-nil, zero value otherwise.

### GetMetaOk

`func (o *AuthFlowNode) GetMetaOk() (*UiNodeMeta, bool)`

GetMetaOk returns a tuple with the Meta field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMeta

`func (o *AuthFlowNode) SetMeta(v UiNodeMeta)`

SetMeta sets Meta field to given value.


### GetType

`func (o *AuthFlowNode) GetType() string`

GetType returns the Type field if non-nil, zero value otherwise.

### GetTypeOk

`func (o *AuthFlowNode) GetTypeOk() (*string, bool)`

GetTypeOk returns a tuple with the Type field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetType

`func (o *AuthFlowNode) SetType(v string)`

SetType sets Type field to given value.



[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


