-- Server-backed trusted devices for Admin web console sessions.
-- Allows Admin sessions to persist in localStorage ONLY on explicitly trusted devices
-- (with 90-day rolling expiry and instant remote revocation from any device or iOS Moderation).
CREATE TABLE IF NOT EXISTS admin_trusted_devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  device_token_hash TEXT UNIQUE NOT NULL,
  session_token_hash TEXT,
  label TEXT NOT NULL,
  device_type TEXT NOT NULL DEFAULT 'desktop',
  browser_hint TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_admin_trusted_devices_user
  ON admin_trusted_devices(user_id, revoked_at, expires_at);
