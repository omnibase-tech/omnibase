# ListEmailDomainsResponse

## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**Domains** | [**[]EmailDomain**](EmailDomain.md) |  | 

## Methods

### NewListEmailDomainsResponse

`func NewListEmailDomainsResponse(domains []EmailDomain, ) *ListEmailDomainsResponse`

NewListEmailDomainsResponse instantiates a new ListEmailDomainsResponse object
This constructor will assign default values to properties that have it defined,
and makes sure properties required by API are set, but the set of arguments
will change when the set of required properties is changed

### NewListEmailDomainsResponseWithDefaults

`func NewListEmailDomainsResponseWithDefaults() *ListEmailDomainsResponse`

NewListEmailDomainsResponseWithDefaults instantiates a new ListEmailDomainsResponse object
This constructor will only assign default values to properties that have it defined,
but it doesn't guarantee that properties required by API are set

### GetDomains

`func (o *ListEmailDomainsResponse) GetDomains() []EmailDomain`

GetDomains returns the Domains field if non-nil, zero value otherwise.

### GetDomainsOk

`func (o *ListEmailDomainsResponse) GetDomainsOk() (*[]EmailDomain, bool)`

GetDomainsOk returns a tuple with the Domains field if it's non-nil, zero value otherwise
and a boolean to check if the value has been set.

### SetDomains

`func (o *ListEmailDomainsResponse) SetDomains(v []EmailDomain)`

SetDomains sets Domains field to given value.


### SetDomainsNil

`func (o *ListEmailDomainsResponse) SetDomainsNil(b bool)`

 SetDomainsNil sets the value for Domains to be an explicit nil

### UnsetDomains
`func (o *ListEmailDomainsResponse) UnsetDomains()`

UnsetDomains ensures that no value is present for Domains, not even an explicit nil

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


