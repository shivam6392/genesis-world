CREATE TABLE IF NOT EXISTS genesis_city_state (
 city_id text PRIMARY KEY,
 version bigint NOT NULL CHECK (version >= 0),
 snapshot jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
