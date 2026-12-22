-- Cloud saves for idle.cycat.dev: Google sign-in, sessions and one save per player.

-- Everyone who has signed in, by Google's id for them (the "sub" in Google's sign-in token).
CREATE TABLE IF NOT EXISTS players (
  google_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Signed-in browsers. Only a SHA-256 hash of each session cookie is kept.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  google_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- One-time codes for a Google sign-in in progress (hashed), each good for 10 minutes.
CREATE TABLE IF NOT EXISTS oauth_states (
  state_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

-- Each player's save: the same text the game keeps in localStorage.
CREATE TABLE IF NOT EXISTS saves (
  google_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  saved_at INTEGER NOT NULL
);
