CREATE TABLE email.domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id TEXT REFERENCES auth.tenants(id) ON DELETE RESTRICT,
    domain TEXT NOT NULL,
    token TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    records JSONB NOT NULL DEFAULT '[]',
    owned_at TIMESTAMPTZ,
    missing_since TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX email_domains_tenant_domain_key ON email.domains (COALESCE(tenant_id, ''), domain);
CREATE UNIQUE INDEX email_domains_owned_domain_key ON email.domains (domain) WHERE owned_at IS NOT NULL;

CREATE TABLE email.senders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id TEXT REFERENCES auth.tenants(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    from_name TEXT NOT NULL DEFAULT '',
    from_email TEXT,
    domain_id UUID REFERENCES email.domains(id) ON DELETE SET NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    ses_tenant_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX email_senders_tenant_name_key ON email.senders (COALESCE(tenant_id, ''), name);
CREATE UNIQUE INDEX email_senders_default_key ON email.senders (COALESCE(tenant_id, '')) WHERE is_default;
CREATE UNIQUE INDEX email_senders_ses_tenant_name_key ON email.senders (ses_tenant_name);
CREATE INDEX email_senders_domain_id_idx ON email.senders (domain_id);

CREATE TRIGGER update_email_senders_updated_at BEFORE UPDATE ON email.senders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE email.history ADD COLUMN sender_id UUID REFERENCES email.senders(id) ON DELETE SET NULL;
CREATE INDEX idx_email_history_sender_id ON email.history (sender_id) WHERE sender_id IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON email.domains, email.senders TO super_user;
