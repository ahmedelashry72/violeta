-- TEST ONLY. Local, throw-away database used by GitHub Actions.
-- There are no migration files in this repo, so this structure is rebuilt
-- from the columns worker.js reads and writes. It is NOT taken from the
-- production database and holds no customer data.

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  created_at TEXT,
  name TEXT,
  mobile TEXT,
  project_type TEXT,
  service TEXT,
  spaces TEXT,
  region TEXT,
  budget TEXT,
  notes TEXT,
  language TEXT,
  lead_source TEXT,
  status TEXT,
  idempotency_key TEXT
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  event_name TEXT,
  step TEXT,
  page TEXT,
  metadata TEXT,
  created_at TEXT
);
