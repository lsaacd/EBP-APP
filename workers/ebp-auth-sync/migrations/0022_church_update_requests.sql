-- Pending community update requests for already-verified live churches.
-- Live churches rows are NEVER mutated directly; every proposed edit (hours,
-- servant/pastor, address, or photos) waits here until admin approval.
CREATE TABLE IF NOT EXISTS church_update_requests (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL,
  change_types_json TEXT NOT NULL DEFAULT '[]',
  proposed_json TEXT NOT NULL,
  photos_mode TEXT NOT NULL DEFAULT 'keep' CHECK (photos_mode IN ('keep', 'add', 'replace')),
  proposed_photos_json TEXT NOT NULL DEFAULT '[]',
  reason TEXT,
  submitter_name TEXT,
  submitter_contact TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_church_update_requests_status
  ON church_update_requests(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_church_update_requests_church
  ON church_update_requests(church_id, created_at DESC);
