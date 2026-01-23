-- Disable the previously scheduled sample-log generator (created earlier)
-- NOTE: this is not a schema change; it removes a scheduled background job.
SELECT cron.unschedule(1);
