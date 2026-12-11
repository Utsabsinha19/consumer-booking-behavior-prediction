-- PostgreSQL 16 Row-Level Security (RLS) Policy for Multi-Tenant Isolation
-- Execute against production PostgreSQL after running SQLAlchemy migrations.

ALTER TABLE prediction_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE batch_scoring_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE immutable_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_metering_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_usage_metering ON usage_metering_events
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_api_keys ON tenant_api_keys
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_predictions ON prediction_audit_logs
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_batch_jobs ON batch_scoring_jobs
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_campaign_rules ON campaign_rules
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_audit_events ON immutable_audit_events
    USING (tenant_id = current_setting('app.current_tenant_id', true));
