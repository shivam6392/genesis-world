-- GENESIS durable singleton world snapshot. Application holds a session advisory
-- lock for its lifetime; never run multiple writers against the same database.
CREATE TABLE IF NOT EXISTS genesis_world_state (
    world_id TEXT PRIMARY KEY CHECK (world_id = 'genesis-prime'),
    version INTEGER NOT NULL CHECK (version = 1),
    tick BIGINT NOT NULL CHECK (tick >= 0),
    snapshot JSONB NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
