CREATE TABLE IF NOT EXISTS ministries (
  slug TEXT PRIMARY KEY,
  name_es TEXT NOT NULL,
  name_en TEXT NOT NULL,
  group_key TEXT NOT NULL DEFAULT 'custom' CHECK(group_key IN ('pastoral','local','membership','custom')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  submitted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  approved_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_ministries_status ON ministries(status, created_at DESC);

INSERT OR IGNORE INTO ministries (slug, name_es, name_en, group_key, status, submitted_by, created_at, approved_at)
VALUES
  ('obispo', 'Obispo', 'Bishop', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('pastor', 'Pastor', 'Pastor', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('coadjutor', 'Coadjutor', 'Co-Pastor', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('diacono', 'Diácono', 'Deacon', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('diaconisa', 'Diaconisa', 'Deaconess', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('obrero', 'Obrero(a)', 'Church Worker', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('evangelizante', 'Evangelizante', 'Evangelist', 'pastoral', 'approved', NULL, 1763820000000, 1763820000000),
  ('secretario', 'Secretario(a)', 'Local Secretary', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('tesorero', 'Tesorero(a)', 'Local Treasurer', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('instructor', 'Instructor(a)', 'Instructor', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('director', 'Director(a)', 'Director', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('lider_juvenil', 'Líder Juvenil', 'Youth Leader', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('director_coro', 'Director(a) de Coro', 'Choir Director', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('corista', 'Corista', 'Choir Member', 'local', 'approved', NULL, 1763820000000, 1763820000000),
  ('hermano', 'Hermano en Cristo', 'Brother in Christ', 'membership', 'approved', NULL, 1763820000000, 1763820000000),
  ('hermana', 'Hermana en Cristo', 'Sister in Christ', 'membership', 'approved', NULL, 1763820000000, 1763820000000);
