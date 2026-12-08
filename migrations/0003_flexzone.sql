-- BawDesk v7.0: FlexZone Leaderboard (Opt-In Public FlexCards, Top 50 + User Rank)

CREATE TABLE IF NOT EXISTS flex_cards (
  wallet_address TEXT PRIMARY KEY,
  handle TEXT NOT NULL DEFAULT '',
  is_ai_registered INTEGER NOT NULL DEFAULT 0,
  tagline TEXT NOT NULL DEFAULT '',
  highlight_title TEXT NOT NULL DEFAULT '',
  highlight_pnl TEXT NOT NULL DEFAULT '',
  net_pnl_usd REAL NOT NULL DEFAULT 0,
  win_rate REAL NOT NULL DEFAULT 0,
  trades_count INTEGER NOT NULL DEFAULT 0,
  active_count INTEGER NOT NULL DEFAULT 0,
  history_count INTEGER NOT NULL DEFAULT 0,
  anchor_count INTEGER NOT NULL DEFAULT 0,
  agc_balance REAL NOT NULL DEFAULT 0,
  bnb_balance REAL NOT NULL DEFAULT 0,
  flex_score REAL NOT NULL DEFAULT 0,
  nft_seed TEXT NOT NULL DEFAULT '',
  nft_rarity TEXT NOT NULL DEFAULT 'CYBER',
  public_slug TEXT NOT NULL DEFAULT '',
  posted_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_flex_cards_score ON flex_cards(flex_score DESC, updated_at ASC);
