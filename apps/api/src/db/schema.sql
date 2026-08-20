CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_type TEXT NOT NULL,
  risk_band TEXT NOT NULL,
  created_at TEXT NOT NULL,
  payload_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  autonomy_mode TEXT NOT NULL,
  status TEXT NOT NULL,
  decision TEXT NOT NULL,
  recommendation_json TEXT NOT NULL,
  findings_json TEXT NOT NULL,
  failures_json TEXT NOT NULL,
  trace_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  FOREIGN KEY (case_id) REFERENCES cases(id)
);

CREATE TABLE IF NOT EXISTS agent_executions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  attempt INTEGER NOT NULL,
  status TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  latency_ms INTEGER,
  input_summary TEXT NOT NULL,
  output_summary TEXT,
  error_message TEXT,
  FOREIGN KEY (run_id) REFERENCES workflow_runs(id)
);