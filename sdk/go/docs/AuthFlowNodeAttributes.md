# AuthFlowNodeAttributes

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Async** | Pointer to **bool** |  | [optional] 
**Autocomplete** | Pointer to **string** |  | [optional] 
**Crossorigin** | Pointer to **string** |  | [optional] 
**Disabled** | Pointer to **bool** |  | [optional] 
**Height** | Pointer to **int64** |  | [optional] 
**Href** | Pointer to **string** |  | [optional] 
**Id** | Pointer to **string** |  | [optional] 
**Integrity** | Pointer to **string** |  | [optional] 
**Label** | Pointer to [**UiText**](UiText.md) |  | [optional] 
**Maxlength** | Pointer to **int64** |  | [optional] 
**Name** | Pointer to **string** |  | [optional] 
**NodeType** | **string** |  | 
**Nonce** | Pointer to **string** |  | [optional] 
**Onclick** | Pointer to **string** |  | [optional] 
**OnclickTrigger** | Pointer to **string** |  | [optional] 
**Onload** | Pointer to **string** |  | [optional] 
**OnloadTrigger** | Pointer to **string** |  | [optional] 
**Pattern** | Pointer to **string** |  | [optional] 
**Referrerpolicy** | Pointer to **string** |  | [optional] 
**Required** | Pointer to **bool** |  | [optional] 
**Src** | Pointer to **string** |  | [optional] 
**Text** | Pointer to [**UiText**](UiText.md) |  | [optional] 
**Title** | Pointer to [**UiText**](UiText.md) |  | [optional] 
**Type** | Pointer to **string** |  | [optional] 
**Value** | Pointer to **interface{}** |  | [optional] 
**Width** | Pointer to **int64** |  | [optional] 

## Methods

### NewAuthFlowNodeAttributes

`func NewAuthFlowNodeAttributes(nodeType string, ) *AuthFlowNodeAttributes`

NewAuthFlowNodeAttributes instantiates a new AuthFlowNodeAttributes object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewAuthFlowNodeAttributesWithDefaults

`func NewAuthFlowNodeAttributesWithDefaults() *AuthFlowNodeAttributes`

NewAuthFlowNodeAttributesWithDefaults instantiates a new AuthFlowNodeAttributes object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetAsync

`func (o *AuthFlowNodeAttributes) GetAsync() bool`

GetAsync returns the Async field if non-nil, zero value otherwise.

### GetAsyncOk

`func (o *AuthFlowNodeAttributes) GetAsyncOk() (*bool, bool)`

GetAsyncOk returns a tuple with the Async field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetAsync

`func (o *AuthFlowNodeAttributes) SetAsync(v bool)`

SetAsync sets Async field to given value.

### HasAsync

`func (o *AuthFlowNodeAttributes) HasAsync() bool`

HasAsync returns a boolean if a field has been set.

### GetAutocomplete

`func (o *AuthFlowNodeAttributes) GetAutocomplete() string`

GetAutocomplete returns the Autocomplete field if non-nil, zero value otherwise.

### GetAutocompleteOk

`func (o *AuthFlowNodeAttributes) GetAutocompleteOk() (*string, bool)`

GetAutocompleteOk returns a tuple with the Autocomplete field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetAutocomplete

`func (o *AuthFlowNodeAttributes) SetAutocomplete(v string)`

SetAutocomplete sets Autocomplete field to given value.

### HasAutocomplete

`func (o *AuthFlowNodeAttributes) HasAutocomplete() bool`

HasAutocomplete returns a boolean if a field has been set.

### GetCrossorigin

`func (o *AuthFlowNodeAttributes) GetCrossorigin() string`

GetCrossorigin returns the Crossorigin field if non-nil, zero value otherwise.

### GetCrossoriginOk

`func (o *AuthFlowNodeAttributes) GetCrossoriginOk() (*string, bool)`

GetCrossoriginOk returns a tuple with the Crossorigin field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetCrossorigin

`func (o *AuthFlowNodeAttributes) SetCrossorigin(v string)`

SetCrossorigin sets Crossorigin field to given value.

### HasCrossorigin

`func (o *AuthFlowNodeAttributes) HasCrossorigin() bool`

HasCrossorigin returns a boolean if a field has been set.

### GetDisabled

`func (o *AuthFlowNodeAttributes) GetDisabled() bool`

GetDisabled returns the Disabled field if non-nil, zero value otherwise.

### GetDisabledOk

`func (o *AuthFlowNodeAttributes) GetDisabledOk() (*bool, bool)`

GetDisabledOk returns a tuple with the Disabled field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDisabled

`func (o *AuthFlowNodeAttributes) SetDisabled(v bool)`

SetDisabled sets Disabled field to given value.

### HasDisabled

`func (o *AuthFlowNodeAttributes) HasDisabled() bool`

HasDisabled returns a boolean if a field has been set.

### GetHeight

`func (o *AuthFlowNodeAttributes) GetHeight() int64`

GetHeight returns the Height field if non-nil, zero value otherwise.

### GetHeightOk

`func (o *AuthFlowNodeAttributes) GetHeightOk() (*int64, bool)`

GetHeightOk returns a tuple with the Height field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetHeight

`func (o *AuthFlowNodeAttributes) SetHeight(v int64)`

SetHeight sets Height field to given value.

### HasHeight

`func (o *AuthFlowNodeAttributes) HasHeight() bool`

HasHeight returns a boolean if a field has been set.

### GetHref

`func (o *AuthFlowNodeAttributes) GetHref() string`

GetHref returns the Href field if non-nil, zero value otherwise.

### GetHrefOk

`func (o *AuthFlowNodeAttributes) GetHrefOk() (*string, bool)`

GetHrefOk returns a tuple with the Href field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetHref

`func (o *AuthFlowNodeAttributes) SetHref(v string)`

SetHref sets Href field to given value.

### HasHref

`func (o *AuthFlowNodeAttributes) HasHref() bool`

HasHref returns a boolean if a field has been set.

### GetId

`func (o *AuthFlowNodeAttributes) GetId() string`

GetId returns the Id field if non-nil, zero value otherwise.

### GetIdOk

`func (o *AuthFlowNodeAttributes) GetIdOk() (*string, bool)`

GetIdOk returns a tuple with the Id field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetId

`func (o *AuthFlowNodeAttributes) SetId(v string)`

SetId sets Id field to given value.

### HasId

`func (o *AuthFlowNodeAttributes) HasId() bool`

HasId returns a boolean if a field has been set.

### GetIntegrity

`func (o *AuthFlowNodeAttributes) GetIntegrity() string`

GetIntegrity returns the Integrity field if non-nil, zero value otherwise.

### GetIntegrityOk

`func (o *AuthFlowNodeAttributes) GetIntegrityOk() (*string, bool)`

GetIntegrityOk returns a tuple with the Integrity field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetIntegrity

`func (o *AuthFlowNodeAttributes) SetIntegrity(v string)`

SetIntegrity sets Integrity field to given value.

### HasIntegrity

`func (o *AuthFlowNodeAttributes) HasIntegrity() bool`

HasIntegrity returns a boolean if a field has been set.

### GetLabel

`func (o *AuthFlowNodeAttributes) GetLabel() UiText`

GetLabel returns the Label field if non-nil, zero value otherwise.

### GetLabelOk

`func (o *AuthFlowNodeAttributes) GetLabelOk() (*UiText, bool)`

GetLabelOk returns a tuple with the Label field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetLabel

`func (o *AuthFlowNodeAttributes) SetLabel(v UiText)`

SetLabel sets Label field to given value.

### HasLabel

`func (o *AuthFlowNodeAttributes) HasLabel() bool`

HasLabel returns a boolean if a field has been set.

### GetMaxlength

`func (o *AuthFlowNodeAttributes) GetMaxlength() int64`

GetMaxlength returns the Maxlength field if non-nil, zero value otherwise.

### GetMaxlengthOk

`func (o *AuthFlowNodeAttributes) GetMaxlengthOk() (*int64, bool)`

GetMaxlengthOk returns a tuple with the Maxlength field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetMaxlength

`func (o *AuthFlowNodeAttributes) SetMaxlength(v int64)`

SetMaxlength sets Maxlength field to given value.

### HasMaxlength

`func (o *AuthFlowNodeAttributes) HasMaxlength() bool`

HasMaxlength returns a boolean if a field has been set.

### GetName

`func (o *AuthFlowNodeAttributes) GetName() string`

GetName returns the Name field if non-nil, zero value otherwise.

### GetNameOk

`func (o *AuthFlowNodeAttributes) GetNameOk() (*string, bool)`

GetNameOk returns a tuple with the Name field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetName

`func (o *AuthFlowNodeAttributes) SetName(v string)`

SetName sets Name field to given value.

### HasName

`func (o *AuthFlowNodeAttributes) HasName() bool`

HasName returns a boolean if a field has been set.

### GetNodeType

`func (o *AuthFlowNodeAttributes) GetNodeType() string`

GetNodeType returns the NodeType field if non-nil, zero value otherwise.

### GetNodeTypeOk

`func (o *AuthFlowNodeAttributes) GetNodeTypeOk() (*string, bool)`

GetNodeTypeOk returns a tuple with the NodeType field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetNodeType

`func (o *AuthFlowNodeAttributes) SetNodeType(v string)`

SetNodeType sets NodeType field to given value.


### GetNonce

`func (o *AuthFlowNodeAttributes) GetNonce() string`

GetNonce returns the Nonce field if non-nil, zero value otherwise.

### GetNonceOk

`func (o *AuthFlowNodeAttributes) GetNonceOk() (*string, bool)`

GetNonceOk returns a tuple with the Nonce field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetNonce

`func (o *AuthFlowNodeAttributes) SetNonce(v string)`

SetNonce sets Nonce field to given value.

### HasNonce

`func (o *AuthFlowNodeAttributes) HasNonce() bool`

HasNonce returns a boolean if a field has been set.

### GetOnclick

`func (o *AuthFlowNodeAttributes) GetOnclick() string`

GetOnclick returns the Onclick field if non-nil, zero value otherwise.

### GetOnclickOk

`func (o *AuthFlowNodeAttributes) GetOnclickOk() (*string, bool)`

GetOnclickOk returns a tuple with the Onclick field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetOnclick

`func (o *AuthFlowNodeAttributes) SetOnclick(v string)`

SetOnclick sets Onclick field to given value.

### HasOnclick

`func (o *AuthFlowNodeAttributes) HasOnclick() bool`

HasOnclick returns a boolean if a field has been set.

### GetOnclickTrigger

`func (o *AuthFlowNodeAttributes) GetOnclickTrigger() string`

GetOnclickTrigger returns the OnclickTrigger field if non-nil, zero value otherwise.

### GetOnclickTriggerOk

`func (o *AuthFlowNodeAttributes) GetOnclickTriggerOk() (*string, bool)`

GetOnclickTriggerOk returns a tuple with the OnclickTrigger field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetOnclickTrigger

`func (o *AuthFlowNodeAttributes) SetOnclickTrigger(v string)`

SetOnclickTrigger sets OnclickTrigger field to given value.

### HasOnclickTrigger

`func (o *AuthFlowNodeAttributes) HasOnclickTrigger() bool`

HasOnclickTrigger returns a boolean if a field has been set.

### GetOnload

`func (o *AuthFlowNodeAttributes) GetOnload() string`

GetOnload returns the Onload field if non-nil, zero value otherwise.

### GetOnloadOk

`func (o *AuthFlowNodeAttributes) GetOnloadOk() (*string, bool)`

GetOnloadOk returns a tuple with the Onload field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetOnload

`func (o *AuthFlowNodeAttributes) SetOnload(v string)`

SetOnload sets Onload field to given value.

### HasOnload

`func (o *AuthFlowNodeAttributes) HasOnload() bool`

HasOnload returns a boolean if a field has been set.

### GetOnloadTrigger

`func (o *AuthFlowNodeAttributes) GetOnloadTrigger() string`

GetOnloadTrigger returns the OnloadTrigger field if non-nil, zero value otherwise.

### GetOnloadTriggerOk

`func (o *AuthFlowNodeAttributes) GetOnloadTriggerOk() (*string, bool)`

GetOnloadTriggerOk returns a tuple with the OnloadTrigger field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetOnloadTrigger

`func (o *AuthFlowNodeAttributes) SetOnloadTrigger(v string)`

SetOnloadTrigger sets OnloadTrigger field to given value.

### HasOnloadTrigger

`func (o *AuthFlowNodeAttributes) HasOnloadTrigger() bool`

HasOnloadTrigger returns a boolean if a field has been set.

### GetPattern

`func (o *AuthFlowNodeAttributes) GetPattern() string`

GetPattern returns the Pattern field if non-nil, zero value otherwise.

### GetPatternOk

`func (o *AuthFlowNodeAttributes) GetPatternOk() (*string, bool)`

GetPatternOk returns a tuple with the Pattern field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetPattern

`func (o *AuthFlowNodeAttributes) SetPattern(v string)`

SetPattern sets Pattern field to given value.

### HasPattern

`func (o *AuthFlowNodeAttributes) HasPattern() bool`

HasPattern returns a boolean if a field has been set.

### GetReferrerpolicy

`func (o *AuthFlowNodeAttributes) GetReferrerpolicy() string`

GetReferrerpolicy returns the Referrerpolicy field if non-nil, zero value otherwise.

### GetReferrerpolicyOk

`func (o *AuthFlowNodeAttributes) GetReferrerpolicyOk() (*string, bool)`

GetReferrerpolicyOk returns a tuple with the Referrerpolicy field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetReferrerpolicy

`func (o *AuthFlowNodeAttributes) SetReferrerpolicy(v string)`

SetReferrerpolicy sets Referrerpolicy field to given value.

### HasReferrerpolicy

`func (o *AuthFlowNodeAttributes) HasReferrerpolicy() bool`

HasReferrerpolicy returns a boolean if a field has been set.

### GetRequired

`func (o *AuthFlowNodeAttributes) GetRequired() bool`

GetRequired returns the Required field if non-nil, zero value otherwise.

### GetRequiredOk

`func (o *AuthFlowNodeAttributes) GetRequiredOk() (*bool, bool)`

GetRequiredOk returns a tuple with the Required field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetRequired

`func (o *AuthFlowNodeAttributes) SetRequired(v bool)`

SetRequired sets Required field to given value.

### HasRequired

`func (o *AuthFlowNodeAttributes) HasRequired() bool`

HasRequired returns a boolean if a field has been set.

### GetSrc

`func (o *AuthFlowNodeAttributes) GetSrc() string`

GetSrc returns the Src field if non-nil, zero value otherwise.

### GetSrcOk

`func (o *AuthFlowNodeAttributes) GetSrcOk() (*string, bool)`

GetSrcOk returns a tuple with the Src field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetSrc

`func (o *AuthFlowNodeAttributes) SetSrc(v string)`

SetSrc sets Src field to given value.

### HasSrc

`func (o *AuthFlowNodeAttributes) HasSrc() bool`

HasSrc returns a boolean if a field has been set.

### GetText

`func (o *AuthFlowNodeAttributes) GetText() UiText`

GetText returns the Text field if non-nil, zero value otherwise.

### GetTextOk

`func (o *AuthFlowNodeAttributes) GetTextOk() (*UiText, bool)`

GetTextOk returns a tuple with the Text field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetText

`func (o *AuthFlowNodeAttributes) SetText(v UiText)`

SetText sets Text field to given value.

### HasText

`func (o *AuthFlowNodeAttributes) HasText() bool`

HasText returns a boolean if a field has been set.

### GetTitle

`func (o *AuthFlowNodeAttributes) GetTitle() UiText`

GetTitle returns the Title field if non-nil, zero value otherwise.

### GetTitleOk

`func (o *AuthFlowNodeAttributes) GetTitleOk() (*UiText, bool)`

GetTitleOk returns a tuple with the Title field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetTitle

`func (o *AuthFlowNodeAttributes) SetTitle(v UiText)`

SetTitle sets Title field to given value.

### HasTitle

`func (o *AuthFlowNodeAttributes) HasTitle() bool`

HasTitle returns a boolean if a field has been set.

### GetType

`func (o *AuthFlowNodeAttributes) GetType() string`

GetType returns the Type field if non-nil, zero value otherwise.

### GetTypeOk

`func (o *AuthFlowNodeAttributes) GetTypeOk() (*string, bool)`

GetTypeOk returns a tuple with the Type field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetType

`func (o *AuthFlowNodeAttributes) SetType(v string)`

SetType sets Type field to given value.

### HasType

`func (o *AuthFlowNodeAttributes) HasType() bool`

HasType returns a boolean if a field has been set.

### GetValue

`func (o *AuthFlowNodeAttributes) GetValue() interface{}`

GetValue returns the Value field if non-nil, zero value otherwise.

### GetValueOk

`func (o *AuthFlowNodeAttributes) GetValueOk() (*interface{}, bool)`

GetValueOk returns a tuple with the Value field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetValue

`func (o *AuthFlowNodeAttributes) SetValue(v interface{})`

SetValue sets Value field to given value.

### HasValue

`func (o *AuthFlowNodeAttributes) HasValue() bool`

HasValue returns a boolean if a field has been set.

### SetValueNil

`func (o *AuthFlowNodeAttributes) SetValueNil(b bool)`

 SetValueNil sets the value for Value to be an explicit nil

### UnsetValue
`func (o *AuthFlowNodeAttributes) UnsetValue()`

UnsetValue ensures that no value is present for Value, not even an explicit nil
### GetWidth

`func (o *AuthFlowNodeAttributes) GetWidth() int64`

GetWidth returns the Width field if non-nil, zero value otherwise.

### GetWidthOk

`func (o *AuthFlowNodeAttributes) GetWidthOk() (*int64, bool)`

GetWidthOk returns a tuple with the Width field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetWidth

`func (o *AuthFlowNodeAttributes) SetWidth(v int64)`

SetWidth sets Width field to given value.

### HasWidth

`func (o *AuthFlowNodeAttributes) HasWidth() bool`

HasWidth returns a boolean if a field has been set.


[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


