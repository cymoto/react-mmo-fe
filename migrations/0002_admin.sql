-- The admin panel for idle.cycat.dev: who else may sign up, and money the admin gives players.
-- (The admin is the account whose email hash is ALLOWED_EMAIL_SHA256 in wrangler.jsonc.)

-- Emails the admin has let in. Anyone here may sign in with Google, as well as the admin.
-- Each email is kept in lower case with no spaces around it.
CREATE TABLE IF NOT EXISTS allowed_emails (
  email TEXT PRIMARY KEY,
  added_at INTEGER NOT NULL
);

-- Money the admin gave a player, waiting for their game to pick it up on its next sync.
-- tier is a money tier id like 'gold' or 'diamond' (src/config/money.ts), and count how many of it,
-- as text, because game money is a BigInt and can be bigger than a database number holds.
-- delivered_at stays empty (NULL) until the player's game says it has added the money.
CREATE TABLE IF NOT EXISTS gifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  count TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  delivered_at INTEGER
);

-- Finding a player's waiting gifts quickly.
CREATE INDEX IF NOT EXISTS gifts_by_player ON gifts (google_id, delivered_at);
