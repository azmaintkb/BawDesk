-- BawDesk: fail-closed edge rate limits.
-- Apply by hand BEFORE deploying the worker that reads this table.
-- The worker does not create this table itself. Until it exists, pairing,
-- confirm, accept, access-check, and FlexZone posts fail closed (HTTP 503).

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT NOT NULL,
  subject TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, subject, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);
