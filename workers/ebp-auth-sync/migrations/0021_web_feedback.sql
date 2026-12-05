-- Private backup table for native website feedback submissions (POST /feedback).
-- Stores a permanent copy alongside email delivery to ADMIN_EMAIL so reports are never lost.
CREATE TABLE IF NOT EXISTS web_feedback (
  id TEXT PRIMARY KEY,
  form_type TEXT NOT NULL CHECK (form_type IN ('audio', 'site')),
  category TEXT NOT NULL,
  hymn_ref TEXT,
  platform TEXT,
  message TEXT NOT NULL,
  contact_email TEXT,
  email_sent INTEGER NOT NULL DEFAULT 0 CHECK (email_sent IN (0, 1)),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_web_feedback_created_at ON web_feedback(created_at DESC);
