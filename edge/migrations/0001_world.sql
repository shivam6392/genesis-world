CREATE TABLE IF NOT EXISTS genesis_world_state (
 world_id TEXT PRIMARY KEY,
 snapshot TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision >= 0),
 advanced_at INTEGER NOT NULL CHECK(advanced_at >= 0)
);
