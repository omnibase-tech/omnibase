-- name: CreateEmailDomain :one
INSERT INTO email.domains (tenant_id, domain, token)
VALUES (sqlc.narg(tenant_id), sqlc.arg(domain), sqlc.arg(token))
RETURNING *;

-- name: ListEmailDomains :many
SELECT *
FROM email.domains
WHERE tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id)
ORDER BY created_at, domain;

-- name: GetEmailDomain :one
SELECT *
FROM email.domains
WHERE id = sqlc.arg(id) AND tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: GetEmailDomainByID :one
SELECT *
FROM email.domains
WHERE id = $1;

-- name: CountEmailDomains :one
SELECT COUNT(*)
FROM email.domains
WHERE tenant_id IS NOT DISTINCT FROM sqlc.narg(tenant_id);

-- name: CountOtherEmailDomainClaims :one
SELECT COUNT(*)
FROM email.domains
WHERE domain = $1 AND id <> $2;

-- name: SaveEmailDomainStatus :one
UPDATE email.domains
SET status = sqlc.arg(status),
    records = sqlc.arg(records),
    verified_at = sqlc.narg(verified_at),
    checked_at = NOW()
WHERE id = sqlc.arg(id)
RETURNING *;

-- name: TakeEmailDomainOwnership :execrows
UPDATE email.domains
SET owned_at = NOW()
WHERE email.domains.id = $1 AND email.domains.owned_at IS NULL
  AND NOT EXISTS (
      SELECT 1
      FROM email.domains other
      WHERE other.domain = email.domains.domain AND other.owned_at IS NOT NULL
  );

-- name: SetEmailDomainMissing :exec
UPDATE email.domains
SET missing_since = sqlc.narg(missing_since),
    owned_at = CASE WHEN sqlc.arg(release)::boolean THEN NULL ELSE owned_at END
WHERE id = sqlc.arg(id);

-- name: DeleteEmailDomain :exec
DELETE FROM email.domains
WHERE id = $1;
