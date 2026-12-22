-- DBA preparation, independent of application migrations. Run with psql only
-- after reviewing inherited PUBLIC grants and authorizing the target database.
-- The creating role must be trusted and able to read the source rows under RLS.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE lab_diagnostics LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE lab_diagnostics SET default_transaction_read_only = on;
GRANT CONNECT ON DATABASE :"DBNAME" TO lab_diagnostics;
CREATE SCHEMA lab_diagnostics_reporting;
REVOKE ALL ON SCHEMA lab_diagnostics_reporting FROM PUBLIC;
CREATE VIEW lab_diagnostics_reporting.hourly_requests WITH (security_barrier=true) AS
  SELECT date_trunc('hour', started_at) AS hour, requested_model, response_model,
         http_status, outcome, count(*) AS requests, avg(duration_ms) AS mean_duration_ms
  FROM public.openrouter_request_traces
  WHERE event_type = 'http_request' AND expires_at > CURRENT_TIMESTAMP
  GROUP BY 1, 2, 3, 4, 5;
REVOKE ALL ON lab_diagnostics_reporting.hourly_requests FROM PUBLIC;
GRANT USAGE ON SCHEMA lab_diagnostics_reporting TO lab_diagnostics;
GRANT SELECT ON lab_diagnostics_reporting.hourly_requests TO lab_diagnostics;
-- Fail closed if existing grants would allow reading private rows or modifying app tables.
DO $$
BEGIN
  IF has_schema_privilege('lab_diagnostics','public','CREATE')
     OR has_database_privilege('lab_diagnostics',current_database(),'CREATE')
     OR EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace
       AND relkind IN ('r','p','v','m','f') AND
       (has_any_column_privilege('lab_diagnostics',oid,'SELECT,INSERT,UPDATE,REFERENCES')
        OR has_table_privilege('lab_diagnostics',oid,'DELETE,TRUNCATE,TRIGGER'))) THEN
    RAISE EXCEPTION 'Review existing PUBLIC grants before provisioning diagnostics';
  END IF;
END $$;
COMMIT;
-- Provision login authentication separately through the secret manager.
