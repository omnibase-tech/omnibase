-- name: CreateEmailSender :one
INSERT INTO email.senders (tenant_id, name, from_name, from_email, domain_id, is_default)
VALUES (
    sqlc.narg(tenant_id),
    sqlc.arg(name),
    sqlc.arg(from_name),
    sqlc.narg(from_email),
    sqlc.narg(domain_id),
    sqlc.arg(is_default)
)
RETURNING *;

-- name: ListEmailSenders :many
SELECT sqlc.embed(s), d.domain, d.status AS domain_status
FROM email.senders s
LEFT JOIN email.domains d ON d.id = s.domain_id
WHERE s.tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id)
ORDER BY s.created_at, s.name;

-- name: GetEmailSender :one
SELECT sqlc.embed(s), d.domain, d.status AS domain_status
FROM email.senders s
LEFT JOIN email.domains d ON d.id = s.domain_id
WHERE s.id = sqlc.arg(id) AND s.tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: FindEmailSenderByName :one
SELECT sqlc.embed(s), d.domain, d.status AS domain_status
FROM email.senders s
LEFT JOIN email.domains d ON d.id = s.domain_id
WHERE s.name = sqlc.arg(name) AND s.tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: FindDefaultEmailSender :one
SELECT sqlc.embed(s), d.domain, d.status AS domain_status
FROM email.senders s
LEFT JOIN email.domains d ON d.id = s.domain_id
WHERE s.is_default AND (s.tenant_id IS NULL OR s.tenant_id = sqlc.narg(tenant_id))
ORDER BY s.tenant_id NULLS LAST
LIMIT 1;

-- name: CountEmailSenders :one
SELECT COUNT(*)
FROM email.senders
WHERE tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: ClearDefaultEmailSender :exec
UPDATE email.senders
SET is_default = false
WHERE is_default AND tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: UpdateEmailSender :one
UPDATE email.senders
SET from_name = sqlc.arg(from_name),
    from_email = sqlc.narg(from_email),
    domain_id = sqlc.narg(domain_id),
    is_default = sqlc.arg(is_default)
WHERE id = sqlc.arg(id)
RETURNING *;

-- name: SetEmailSenderSESTenant :exec
UPDATE email.senders
SET ses_tenant_name = sqlc.arg(ses_tenant_name)::text
WHERE id = sqlc.arg(id);

-- name: DeleteEmailSender :exec
DELETE FROM email.senders
WHERE id = $1;

-- name: ListEmailSendersByDomain :many
SELECT *
FROM email.senders
WHERE domain_id = $1;
