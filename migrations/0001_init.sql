-- InterLaw Co. - initial schema (Cloudflare D1 / SQLite)

CREATE TABLE users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT NOT NULL UNIQUE,                      -- always stored lower-case
  name        TEXT NOT NULL DEFAULT '',
  role        TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'lawyer', 'staff')),
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  last_login  TEXT
);

CREATE TABLE cases (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,                             -- short name of the matter
  case_type   TEXT NOT NULL DEFAULT 'civil' CHECK (case_type IN ('civil', 'criminal', 'contract', 'business', 'other')),
  black_no    TEXT NOT NULL DEFAULT '',                  -- เลขคดีดำ
  red_no      TEXT NOT NULL DEFAULT '',                  -- เลขคดีแดง
  court       TEXT NOT NULL DEFAULT '',
  client_name TEXT NOT NULL DEFAULT '',
  opponent    TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  opened_on   TEXT NOT NULL DEFAULT '',                  -- YYYY-MM-DD (Gregorian; the UI shows B.E.)
  summary     TEXT NOT NULL DEFAULT '',                  -- facts / result, for finding similar work later
  notes       TEXT NOT NULL DEFAULT '',
  search_text TEXT NOT NULL DEFAULT '',                  -- normalised blob used by search
  created_by  INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_cases_type   ON cases(case_type);
CREATE INDEX idx_cases_status ON cases(status);

CREATE TABLE documents (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id      INTEGER REFERENCES cases(id) ON DELETE CASCADE,   -- NULL = general working document
  title        TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'other',
  doc_date     TEXT NOT NULL DEFAULT '',                          -- YYYY-MM-DD
  tags         TEXT NOT NULL DEFAULT '',
  file_key     TEXT NOT NULL UNIQUE,                              -- object key in R2
  file_name    TEXT NOT NULL,
  mime         TEXT NOT NULL,
  size         INTEGER NOT NULL DEFAULT 0,
  text_content TEXT NOT NULL DEFAULT '',                          -- text pulled from the file in the browser (for snippets)
  search_text  TEXT NOT NULL DEFAULT '',                          -- normalised title + tags + file name + text
  uploaded_by  INTEGER REFERENCES users(id),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_documents_case     ON documents(case_id);
CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_documents_created  ON documents(created_at);

-- Who opened / uploaded / deleted what, and when.
CREATE TABLE audit_log (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       TEXT NOT NULL DEFAULT (datetime('now')),
  user_id  INTEGER,
  email    TEXT NOT NULL DEFAULT '',
  action   TEXT NOT NULL,
  target   TEXT NOT NULL DEFAULT '',
  detail   TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_audit_at ON audit_log(at);

-- Failed sign-in attempts per (hashed) IP, to slow down guessing of e-mail addresses.
CREATE TABLE login_attempts (
  ip_hash TEXT NOT NULL,
  at      INTEGER NOT NULL                                -- unix seconds
);
CREATE INDEX idx_login_attempts ON login_attempts(ip_hash, at);
