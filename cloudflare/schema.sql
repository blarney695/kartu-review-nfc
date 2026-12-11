-- HERO NFC V4 prototype: fresh D1 database, no legacy Apps Script migration.
CREATE TABLE IF NOT EXISTS cards (
 id TEXT PRIMARY KEY,
 store_name TEXT,
 place_id TEXT,
 review_url TEXT,
 pin_salt TEXT,
 pin_hash TEXT,
 pin_iterations INTEGER,
 active INTEGER NOT NULL DEFAULT 0,
 failed_attempts INTEGER NOT NULL DEFAULT 0,
 locked_until INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT
);
CREATE TABLE IF NOT EXISTS api_usage (day TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0);
-- Provision card IDs through an administrator-only workflow. Demo only:
INSERT OR IGNORE INTO cards(id) VALUES ('KARTUTEST1500');
