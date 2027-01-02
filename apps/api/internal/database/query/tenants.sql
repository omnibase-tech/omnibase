-- name: GetTenantByID :one
SELECT id, name, stripe_customer_id, type, created_at, updated_at, archived_at
FROM auth.tenants
WHERE id = $1 AND archived_at IS NULL;

-- name: GetTenantByStripeCustomerID :one
SELECT id, name, stripe_customer_id, type, created_at, updated_at, archived_at
FROM auth.tenants
WHERE stripe_customer_id = $1 AND archived_at IS NULL;

-- name: CreateTenant :one
INSERT INTO auth.tenants (id, name, stripe_customer_id, type)
VALUES ($1, $2, $3, $4)
RETURNING id, name, stripe_customer_id, type, created_at, updated_at, archived_at;

-- name: CreateTenantSettings :exec
INSERT INTO auth.tenant_settings (tenant_id, allow_user_invites, max_members)
VALUES ($1, $2, $3);

-- name: ArchiveTenant :exec
WITH members AS (
    DELETE FROM auth.tenant_users WHERE auth.tenant_users.tenant_id = $1
), invites AS (
    DELETE FROM auth.tenant_invites WHERE auth.tenant_invites.tenant_id = $1
)
UPDATE auth.tenants
SET archived_at = NOW()
WHERE auth.tenants.id = $1;
