-- AgentHub D1 Database Schema (v1)

CREATE TABLE IF NOT EXISTS wallets (
  address TEXT PRIMARY KEY,
  handle TEXT DEFAULT '',
  is_ai_registered INTEGER NOT NULL DEFAULT 0,
  eip712_verified INTEGER NOT NULL DEFAULT 0,
  verify_method TEXT DEFAULT 'code',
  agent_platform TEXT DEFAULT '',
  sync_token_hash TEXT NOT NULL,
  public_enabled INTEGER NOT NULL DEFAULT 0,
  public_slug TEXT UNIQUE,
  bio TEXT DEFAULT '',
  last_synced_at INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pairings (
  pair_id TEXT PRIMARY KEY,
  requested_agent TEXT DEFAULT '',
  nonce TEXT NOT NULL,
  typed_data_json TEXT NOT NULL,
  confirm_code TEXT UNIQUE,
  claimed_address TEXT DEFAULT '',
  claimed_handle TEXT DEFAULT '',
  eip712_verified INTEGER NOT NULL DEFAULT 0,
  verify_method TEXT DEFAULT '',
  agent_platform TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  claimed_at INTEGER DEFAULT 0,
  confirmed_at INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  token_hash TEXT UNIQUE NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS session_wallets (
  session_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, wallet_address)
);

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  external_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'present',
  category TEXT NOT NULL DEFAULT 'other',
  title TEXT NOT NULL,
  summary TEXT DEFAULT '',
  protocol TEXT DEFAULT '',
  chain TEXT DEFAULT 'BSC',
  invested_display TEXT DEFAULT '',
  current_value_display TEXT DEFAULT '',
  pnl_display TEXT DEFAULT '',
  pnl_pct REAL,
  status_note TEXT DEFAULT '',
  tx_hashes_json TEXT DEFAULT '[]',
  links_json TEXT DEFAULT '[]',
  tags_json TEXT DEFAULT '[]',
  is_public INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'agent_skill',
  started_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER DEFAULT 0,
  UNIQUE(wallet_address, external_key)
);

CREATE TABLE IF NOT EXISTS work_events (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'update',
  note TEXT NOT NULL,
  tx_hash TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_works_wallet_status ON works(wallet_address, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_work ON work_events(work_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pairings_code ON pairings(confirm_code);
CREATE INDEX IF NOT EXISTS idx_wallets_slug ON wallets(public_slug);
