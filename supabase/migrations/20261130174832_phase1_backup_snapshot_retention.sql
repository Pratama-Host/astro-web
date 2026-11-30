CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

SELECT cron.schedule(
  'astro-cms-snapshot-retention',
  '17 3 * * *',
  $job$
    DELETE FROM backup_private.cms_snapshots
    WHERE created_at < now() - interval '30 days'
      AND snapshot_id NOT IN (
        SELECT snapshot_id
        FROM backup_private.cms_snapshots
        ORDER BY created_at DESC
        LIMIT 10
      );
  $job$
);

SELECT cron.schedule(
  'astro-cron-run-history-retention',
  '27 3 * * *',
  $job$
    DELETE FROM cron.job_run_details
    WHERE end_time < now() - interval '7 days';
  $job$
);
