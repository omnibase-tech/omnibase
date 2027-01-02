import { AuthApi, DatabaseApi, EmailApi, InvitesApi, MembersApi, PermissionsApi, PlatformApi, RolesApi, StorageApi, StripeApi, StripeConfigApi, TenantsApi } from "../generated";
import { Configuration } from "../generated";
export type RequestOptions = RequestInit;
export type AuthCreateAuthFlowParams = Pick<NonNullable<Parameters<AuthApi["createAuthFlow"]>[0]>, "type"> & {
    body: NonNullable<Parameters<AuthApi["createAuthFlow"]>[0]>["createAuthFlowRequest"];
};
export type AuthExchangeSessionTokenParams = Pick<NonNullable<Parameters<AuthApi["exchangeSessionToken"]>[0]>, "initCode" | "returnToCode">;
export type AuthGetAuthErrorParams = Pick<NonNullable<Parameters<AuthApi["getAuthError"]>[0]>, "id">;
export type AuthGetAuthFlowParams = Pick<NonNullable<Parameters<AuthApi["getAuthFlow"]>[0]>, "id" | "type">;
export type AuthGetSettingsFlowParams = Pick<NonNullable<Parameters<AuthApi["getSettingsFlow"]>[0]>, "id">;
export type AuthLogoutParams = Pick<NonNullable<Parameters<AuthApi["logout"]>[0]>, "cookie">;
export type AuthSubmitAuthFlowParams = Pick<NonNullable<Parameters<AuthApi["submitAuthFlow"]>[0]>, "id" | "type"> & {
    body: NonNullable<Parameters<AuthApi["submitAuthFlow"]>[0]>["submitAuthFlowRequest"];
};
export type AuthSubmitSettingsFlowParams = Pick<NonNullable<Parameters<AuthApi["submitSettingsFlow"]>[0]>, "id"> & {
    body: NonNullable<Parameters<AuthApi["submitSettingsFlow"]>[0]>["submitAuthFlowRequest"];
};
export type DatabaseGenerateDatabaseTypesParams = Pick<NonNullable<Parameters<DatabaseApi["generateDatabaseTypes"]>[0]>, "language" | "schemas">;
export type EmailCheckEmailDomainParams = Pick<NonNullable<Parameters<EmailApi["checkEmailDomain"]>[0]>, "domainId">;
export type EmailDeleteEmailDomainParams = Pick<NonNullable<Parameters<EmailApi["deleteEmailDomain"]>[0]>, "domainId">;
export type EmailDeleteEmailSenderParams = Pick<NonNullable<Parameters<EmailApi["deleteEmailSender"]>[0]>, "senderId">;
export type EmailDeleteEmailTemplateParams = Pick<NonNullable<Parameters<EmailApi["deleteEmailTemplate"]>[0]>, "type">;
export type EmailDeleteSystemEmailTemplateParams = Pick<NonNullable<Parameters<EmailApi["deleteSystemEmailTemplate"]>[0]>, "name">;
export type EmailGetEmailDomainParams = Pick<NonNullable<Parameters<EmailApi["getEmailDomain"]>[0]>, "domainId">;
export type EmailGetEmailSenderUsageParams = Pick<NonNullable<Parameters<EmailApi["getEmailSenderUsage"]>[0]>, "senderId" | "days">;
export type EmailServeEmailTemplateParams = Pick<NonNullable<Parameters<EmailApi["serveEmailTemplate"]>[0]>, "templateName" | "type">;
export type EmailServeSystemEmailTemplateParams = Pick<NonNullable<Parameters<EmailApi["serveSystemEmailTemplate"]>[0]>, "name" | "type">;
export type EmailUpdateEmailSenderParams = Pick<NonNullable<Parameters<EmailApi["updateEmailSender"]>[0]>, "senderId"> & {
    body: NonNullable<Parameters<EmailApi["updateEmailSender"]>[0]>["updateEmailSenderRequest"];
};
export type StripeCalculatePriceCostParams = Pick<NonNullable<Parameters<StripeApi["calculatePriceCost"]>[0]>, "priceId"> & {
    body: NonNullable<Parameters<StripeApi["calculatePriceCost"]>[0]>["calculatePriceCostRequest"];
};
export type StripeGetMeterByIDParams = Pick<NonNullable<Parameters<StripeApi["getMeterByID"]>[0]>, "meterId">;
export type StripeGetPriceByIDParams = Pick<NonNullable<Parameters<StripeApi["getPriceByID"]>[0]>, "priceId">;
export type StripeGetProductByIDParams = Pick<NonNullable<Parameters<StripeApi["getProductByID"]>[0]>, "productId">;
export type StripeConfigGetStripeConfigHistoryParams = Pick<NonNullable<Parameters<StripeConfigApi["getStripeConfigHistory"]>[0]>, "limit" | "offset">;
export type TenantsGetTenantByIDParams = Pick<NonNullable<Parameters<TenantsApi["getTenantByID"]>[0]>, "tenantId">;
export type TenantsGetTenantByStripeCustomerIDParams = Pick<NonNullable<Parameters<TenantsApi["getTenantByStripeCustomerID"]>[0]>, "stripeCustomerId">;
export type TenantsRolesDeleteRoleParams = Pick<NonNullable<Parameters<RolesApi["deleteRole"]>[0]>, "roleId">;
export type TenantsRolesListRoleDefinitionsParams = Pick<NonNullable<Parameters<RolesApi["listRoleDefinitions"]>[0]>, "subject">;
export type TenantsRolesUpdateRoleParams = Pick<NonNullable<Parameters<RolesApi["updateRole"]>[0]>, "roleId"> & {
    body: NonNullable<Parameters<RolesApi["updateRole"]>[0]>["updateRoleRequest"];
};
export interface AuthNamespace {
    createAuthFlow(params: AuthCreateAuthFlowParams, opts?: RequestOptions): ReturnType<AuthApi["createAuthFlow"]>;
    createSettingsFlow(body: NonNullable<Parameters<AuthApi["createSettingsFlow"]>[0]>["createAuthFlowRequest"], opts?: RequestOptions): ReturnType<AuthApi["createSettingsFlow"]>;
    createUser(body: NonNullable<Parameters<AuthApi["createUser"]>[0]>["createUserRequest"], opts?: RequestOptions): ReturnType<AuthApi["createUser"]>;
    exchangeSessionToken(params: AuthExchangeSessionTokenParams, opts?: RequestOptions): ReturnType<AuthApi["exchangeSessionToken"]>;
    getActiveTenant(opts?: RequestOptions): ReturnType<AuthApi["getActiveTenant"]>;
    getAuthError(params: AuthGetAuthErrorParams, opts?: RequestOptions): ReturnType<AuthApi["getAuthError"]>;
    getAuthFlow(params: AuthGetAuthFlowParams, opts?: RequestOptions): ReturnType<AuthApi["getAuthFlow"]>;
    getIdentity(opts?: RequestOptions): ReturnType<AuthApi["getIdentity"]>;
    getSession(opts?: RequestOptions): ReturnType<AuthApi["getSession"]>;
    getSettingsFlow(params: AuthGetSettingsFlowParams, opts?: RequestOptions): ReturnType<AuthApi["getSettingsFlow"]>;
    listTenants(opts?: RequestOptions): ReturnType<AuthApi["listTenants"]>;
    logout(params: AuthLogoutParams, opts?: RequestOptions): ReturnType<AuthApi["logout"]>;
    submitAuthFlow(params: AuthSubmitAuthFlowParams, opts?: RequestOptions): ReturnType<AuthApi["submitAuthFlow"]>;
    submitSettingsFlow(params: AuthSubmitSettingsFlowParams, opts?: RequestOptions): ReturnType<AuthApi["submitSettingsFlow"]>;
    whoAmI(opts?: RequestOptions): ReturnType<AuthApi["whoAmI"]>;
}
export declare function createAuth(configuration: Configuration): AuthNamespace;
export interface DatabaseNamespace {
    generateDatabaseTypes(params: DatabaseGenerateDatabaseTypesParams, opts?: RequestOptions): ReturnType<DatabaseApi["generateDatabaseTypes"]>;
    getDatabaseMigrationStatus(request: NonNullable<Parameters<DatabaseApi["getDatabaseMigrationStatus"]>[0]>, opts?: RequestOptions): ReturnType<DatabaseApi["getDatabaseMigrationStatus"]>;
    getPlatformMigrations(opts?: RequestOptions): ReturnType<DatabaseApi["getPlatformMigrations"]>;
    rollbackDatabaseMigrations(request: NonNullable<Parameters<DatabaseApi["rollbackDatabaseMigrations"]>[0]>, opts?: RequestOptions): ReturnType<DatabaseApi["rollbackDatabaseMigrations"]>;
    uploadDatabaseMigrations(request: NonNullable<Parameters<DatabaseApi["uploadDatabaseMigrations"]>[0]>, opts?: RequestOptions): ReturnType<DatabaseApi["uploadDatabaseMigrations"]>;
}
export declare function createDatabase(configuration: Configuration): DatabaseNamespace;
export interface EmailNamespace {
    checkEmailDomain(params: EmailCheckEmailDomainParams, opts?: RequestOptions): ReturnType<EmailApi["checkEmailDomain"]>;
    createEmailDomain(body: NonNullable<Parameters<EmailApi["createEmailDomain"]>[0]>["createEmailDomainRequest"], opts?: RequestOptions): ReturnType<EmailApi["createEmailDomain"]>;
    createEmailSender(body: NonNullable<Parameters<EmailApi["createEmailSender"]>[0]>["createEmailSenderRequest"], opts?: RequestOptions): ReturnType<EmailApi["createEmailSender"]>;
    createOrUpdateEmailTemplate(body: NonNullable<Parameters<EmailApi["createOrUpdateEmailTemplate"]>[0]>["upsertTemplateRequest"], opts?: RequestOptions): ReturnType<EmailApi["createOrUpdateEmailTemplate"]>;
    createOrUpdateSystemEmailTemplate(body: NonNullable<Parameters<EmailApi["createOrUpdateSystemEmailTemplate"]>[0]>["upsertSystemTemplateRequest"], opts?: RequestOptions): ReturnType<EmailApi["createOrUpdateSystemEmailTemplate"]>;
    deleteEmailDomain(params: EmailDeleteEmailDomainParams, opts?: RequestOptions): ReturnType<EmailApi["deleteEmailDomain"]>;
    deleteEmailSender(params: EmailDeleteEmailSenderParams, opts?: RequestOptions): ReturnType<EmailApi["deleteEmailSender"]>;
    deleteEmailTemplate(params: EmailDeleteEmailTemplateParams, opts?: RequestOptions): ReturnType<EmailApi["deleteEmailTemplate"]>;
    deleteSystemEmailTemplate(params: EmailDeleteSystemEmailTemplateParams, opts?: RequestOptions): ReturnType<EmailApi["deleteSystemEmailTemplate"]>;
    getEmailDomain(params: EmailGetEmailDomainParams, opts?: RequestOptions): ReturnType<EmailApi["getEmailDomain"]>;
    getEmailSenderUsage(params: EmailGetEmailSenderUsageParams, opts?: RequestOptions): ReturnType<EmailApi["getEmailSenderUsage"]>;
    getEmailTemplates(opts?: RequestOptions): ReturnType<EmailApi["getEmailTemplates"]>;
    getSystemEmailTemplates(opts?: RequestOptions): ReturnType<EmailApi["getSystemEmailTemplates"]>;
    listEmailDomains(opts?: RequestOptions): ReturnType<EmailApi["listEmailDomains"]>;
    listEmailSenders(opts?: RequestOptions): ReturnType<EmailApi["listEmailSenders"]>;
    sendEmail(body: NonNullable<Parameters<EmailApi["sendEmail"]>[0]>["sendTemplateRequest"], opts?: RequestOptions): ReturnType<EmailApi["sendEmail"]>;
    sendEmailHTML(body: NonNullable<Parameters<EmailApi["sendEmailHTML"]>[0]>["sendHTMLRequest"], opts?: RequestOptions): ReturnType<EmailApi["sendEmailHTML"]>;
    serveEmailTemplate(params: EmailServeEmailTemplateParams, opts?: RequestOptions): ReturnType<EmailApi["serveEmailTemplate"]>;
    serveSystemEmailTemplate(params: EmailServeSystemEmailTemplateParams, opts?: RequestOptions): ReturnType<EmailApi["serveSystemEmailTemplate"]>;
    updateEmailSender(params: EmailUpdateEmailSenderParams, opts?: RequestOptions): ReturnType<EmailApi["updateEmailSender"]>;
}
export declare function createEmail(configuration: Configuration): EmailNamespace;
export interface PermissionsNamespace {
    checkPermission(body: NonNullable<Parameters<PermissionsApi["checkPermission"]>[0]>["checkRequest"], opts?: RequestOptions): ReturnType<PermissionsApi["checkPermission"]>;
    createRelationship(body: NonNullable<Parameters<PermissionsApi["createRelationship"]>[0]>["createRelationshipRequest"], opts?: RequestOptions): ReturnType<PermissionsApi["createRelationship"]>;
    deleteRelationship(body: NonNullable<Parameters<PermissionsApi["deleteRelationship"]>[0]>["deleteRelationshipRequest"], opts?: RequestOptions): ReturnType<PermissionsApi["deleteRelationship"]>;
    deployPermissionNamespaces(request: NonNullable<Parameters<PermissionsApi["deployPermissionNamespaces"]>[0]>, opts?: RequestOptions): ReturnType<PermissionsApi["deployPermissionNamespaces"]>;
    getPermissionRequirements(opts?: RequestOptions): ReturnType<PermissionsApi["getPermissionRequirements"]>;
}
export declare function createPermissions(configuration: Configuration): PermissionsNamespace;
export interface PlatformNamespace {
    getPlatformRequirements(opts?: RequestOptions): ReturnType<PlatformApi["getPlatformRequirements"]>;
}
export declare function createPlatform(configuration: Configuration): PlatformNamespace;
export interface StorageNamespace {
    deleteObject(body: NonNullable<Parameters<StorageApi["deleteObject"]>[0]>["deleteObjectRequest"], opts?: RequestOptions): ReturnType<StorageApi["deleteObject"]>;
    downloadFile(body: NonNullable<Parameters<StorageApi["downloadFile"]>[0]>["downloadRequest"], opts?: RequestOptions): ReturnType<StorageApi["downloadFile"]>;
    getStorageCredentials(opts?: RequestOptions): ReturnType<StorageApi["getStorageCredentials"]>;
    makeFilePublic(body: NonNullable<Parameters<StorageApi["makeFilePublic"]>[0]>["makePublicRequest"], opts?: RequestOptions): ReturnType<StorageApi["makeFilePublic"]>;
    uploadFile(body: NonNullable<Parameters<StorageApi["uploadFile"]>[0]>["uploadRequest"], opts?: RequestOptions): ReturnType<StorageApi["uploadFile"]>;
}
export declare function createStorage(configuration: Configuration): StorageNamespace;
export interface StripeConfigNamespace {
    archiveAllStripeConfig(body: NonNullable<Parameters<StripeConfigApi["archiveAllStripeConfig"]>[0]>["archiveAllInputBody"], opts?: RequestOptions): ReturnType<StripeConfigApi["archiveAllStripeConfig"]>;
    getStripeConfigHistory(params: StripeConfigGetStripeConfigHistoryParams, opts?: RequestOptions): ReturnType<StripeConfigApi["getStripeConfigHistory"]>;
    getStripeConfigStatus(body: NonNullable<Parameters<StripeConfigApi["getStripeConfigStatus"]>[0]>["stripeConfigRequest"], opts?: RequestOptions): ReturnType<StripeConfigApi["getStripeConfigStatus"]>;
    pullStripeConfig(opts?: RequestOptions): ReturnType<StripeConfigApi["pullStripeConfig"]>;
    updateStripeConfig(body: NonNullable<Parameters<StripeConfigApi["updateStripeConfig"]>[0]>["stripeConfigRequest"], opts?: RequestOptions): ReturnType<StripeConfigApi["updateStripeConfig"]>;
    validateStripeConfig(body: NonNullable<Parameters<StripeConfigApi["validateStripeConfig"]>[0]>["stripeConfigRequest"], opts?: RequestOptions): ReturnType<StripeConfigApi["validateStripeConfig"]>;
}
export declare function createStripeConfig(configuration: Configuration): StripeConfigNamespace;
export interface StripeNamespace {
    calculatePriceCost(params: StripeCalculatePriceCostParams, opts?: RequestOptions): ReturnType<StripeApi["calculatePriceCost"]>;
    getMeterByID(params: StripeGetMeterByIDParams, opts?: RequestOptions): ReturnType<StripeApi["getMeterByID"]>;
    getPriceByID(params: StripeGetPriceByIDParams, opts?: RequestOptions): ReturnType<StripeApi["getPriceByID"]>;
    getProductByID(params: StripeGetProductByIDParams, opts?: RequestOptions): ReturnType<StripeApi["getProductByID"]>;
    getStripeConfig(opts?: RequestOptions): ReturnType<StripeApi["getStripeConfig"]>;
    getStripeConfigAdmin(opts?: RequestOptions): ReturnType<StripeApi["getStripeConfigAdmin"]>;
    getStripeConfigSchema(opts?: RequestOptions): ReturnType<StripeApi["getStripeConfigSchema"]>;
    listWebhooks(opts?: RequestOptions): ReturnType<StripeApi["listWebhooks"]>;
    config: StripeConfigNamespace;
}
export declare function createStripe(configuration: Configuration): StripeNamespace;
export interface TenantsInvitesNamespace {
    acceptInvite(body: NonNullable<Parameters<InvitesApi["acceptInvite"]>[0]>["acceptRequest"], opts?: RequestOptions): ReturnType<InvitesApi["acceptInvite"]>;
    createInvite(body: NonNullable<Parameters<InvitesApi["createInvite"]>[0]>["createRequest"], opts?: RequestOptions): ReturnType<InvitesApi["createInvite"]>;
}
export declare function createTenantsInvites(configuration: Configuration): TenantsInvitesNamespace;
export interface TenantsMembersNamespace {
    listTenantUsers(opts?: RequestOptions): ReturnType<MembersApi["listTenantUsers"]>;
    removeTenantUser(body: NonNullable<Parameters<MembersApi["removeTenantUser"]>[0]>["deleteRequest"], opts?: RequestOptions): ReturnType<MembersApi["removeTenantUser"]>;
    updateTenantUserRole(body: NonNullable<Parameters<MembersApi["updateTenantUserRole"]>[0]>["updateUserRoleRequest"], opts?: RequestOptions): ReturnType<MembersApi["updateTenantUserRole"]>;
}
export declare function createTenantsMembers(configuration: Configuration): TenantsMembersNamespace;
export interface TenantsRolesNamespace {
    createRole(body: NonNullable<Parameters<RolesApi["createRole"]>[0]>["createRoleRequest"], opts?: RequestOptions): ReturnType<RolesApi["createRole"]>;
    deleteRole(params: TenantsRolesDeleteRoleParams, opts?: RequestOptions): ReturnType<RolesApi["deleteRole"]>;
    listRoleDefinitions(params: TenantsRolesListRoleDefinitionsParams, opts?: RequestOptions): ReturnType<RolesApi["listRoleDefinitions"]>;
    listRoles(opts?: RequestOptions): ReturnType<RolesApi["listRoles"]>;
    updateRole(params: TenantsRolesUpdateRoleParams, opts?: RequestOptions): ReturnType<RolesApi["updateRole"]>;
}
export declare function createTenantsRoles(configuration: Configuration): TenantsRolesNamespace;
export interface TenantsNamespace {
    createTenant(body: NonNullable<Parameters<TenantsApi["createTenant"]>[0]>["createTenantRequest"], opts?: RequestOptions): ReturnType<TenantsApi["createTenant"]>;
    deleteTenant(opts?: RequestOptions): ReturnType<TenantsApi["deleteTenant"]>;
    getTenantByID(params: TenantsGetTenantByIDParams, opts?: RequestOptions): ReturnType<TenantsApi["getTenantByID"]>;
    getTenantByStripeCustomerID(params: TenantsGetTenantByStripeCustomerIDParams, opts?: RequestOptions): ReturnType<TenantsApi["getTenantByStripeCustomerID"]>;
    switchActiveTenant(body: NonNullable<Parameters<TenantsApi["switchActiveTenant"]>[0]>["switchActiveRequest"], opts?: RequestOptions): ReturnType<TenantsApi["switchActiveTenant"]>;
    invites: TenantsInvitesNamespace;
    members: TenantsMembersNamespace;
    roles: TenantsRolesNamespace;
}
export declare function createTenants(configuration: Configuration): TenantsNamespace;
export interface Client {
    auth: AuthNamespace;
    database: DatabaseNamespace;
    email: EmailNamespace;
    permissions: PermissionsNamespace;
    platform: PlatformNamespace;
    storage: StorageNamespace;
    stripe: StripeNamespace;
    tenants: TenantsNamespace;
}
export declare function createClient(configuration: Configuration): Client;
