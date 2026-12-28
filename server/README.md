# GENESIS simulation server

Requires Node.js 24+. Run `npm ci && npm start` in this directory. The default simulator listens on port 3001. For live updates, subscribe to the SSE event named `world`.

## Runtime configuration

|Variable|Default|Purpose|
|---|---|---|
|PORT|3001|HTTP listener|
|HOST|0.0.0.0|Bind interface|
|WORLD_FILE|data/genesis.json|Local atomic snapshot path; use a durable volume|
|WORLD_SEED|101042|Unsigned 32-bit seed for an initially empty store|
|TICK_MS|1400|Delay between durable world ticks (100–60000 ms)|
|WEB_ORIGIN|empty|Explicit allowlisted frontend origin, e.g. https://genesis.example; same-origin requests accepted|
|DATABASE_URL|empty|Optional PostgreSQL connection string; use TLS and a dedicated database|
|ALLOW_GUEST_PUBLISH|true in development, false in production|Set explicitly to true to enable anonymous global publishing; default production mode is read-only except private previews|
|LOG_REQUESTS|0|Enable structured request summaries|

No browser connection is needed for ticks. All ticks and species publications serialize through one authoritative execution queue. Each candidate state is persisted before readers see it. The local file store requires one process and a persistent filesystem; PostgreSQL mode acquires a session advisory lock to prevent two writers. In both modes, corrupted or unavailable state fails closed rather than silently resetting the universe. In PostgreSQL mode startup runs the idempotent SQL migration in `migrations/001_world.sql`. PostgreSQL connectivity and failover have not yet been verified against a live database. If connecting via a pooler use a direct connection or session pooling, never transaction pooling.

The engine pauses on a storage failure. A sleeping/free-tier host will pause the simulation when the process stops; it does not provide wall-clock catch-up. Persistent server-side evolution requires an active process. Back up the persistent file or database externally; this release does not configure hosting backups.

## API

|Method and path|Result|
|---|---|
|GET /api/health|status, tick, world ID, persistence mode and realtime protocol|
|GET /api/world|Complete current snapshot with creature coordinates, species, history, climate, terrain, events|
|GET /api/species|Species definitions and population/genetic metrics|
|POST /api/species|Validate and publish a species; HTTP 201 with species data|
|POST /api/species/preview|Run a private deterministic 36-tick sandbox without changing the global world|
|GET /api/leaderboard|Rankings from actual population/generation/peak metrics|
|GET /api/schema|Available diets, trait ranges and resource caps|
|GET /api/events|Server-sent snapshots; reconnect after 3 seconds if disconnected|

See the declarative JSON Schema in `schemas/species.schema.json`. Example:

```json
{"name":"Azure Grazer","color":"#4d91ef","diet":"herbivore","genome":{"speed":1.2,"size":1,"metabolism":1,"fertility":1.2,"resilience":1},"description":"A resilient herd."}
```

Write bodies are bounded to 8 KiB with strict field validation; arbitrary code and unknown fields are never executed. Current limits: 1200 living creatures, 64 species, 180 history points, 80 events, 48 spectator streams, 10 write requests and 240 total requests per IP per minute. In proxy deployments the IP quota aggregates shared proxy clients; production authentication and identity-aware quotas remain future work. Global publishing is enabled for local development and disabled by default when NODE_ENV=production. On a public demo the private preview is still available. If guest publishing is explicitly enabled, anonymous contributions are attributed to "Guest", not falsely claimed as GitHub-authenticated creators. The leaderboard is computed from actual simulation state and is not a competitive anti-cheat implementation.

## Verification

`npm test` executes eight tests for reproducibility, ecological bounds, input validation, preview isolation, crash-safe recovery/refusal of invalid files, HTTP and SSE contracts, autonomous ticking, write limiting, and read-only production guest publishing controls.

`npm run bench` runs 500 fixed-seed in-memory ticks. Results are local and omit persistence latency, HTTP load or real hosting performance.

The single-world model is scientifically inspired, not validated as a biological forecasting model. Server-side movement, resource competition, mutation, reproduction, natural selection, climate, weather and stochastic hazards are implemented. Multi-world migration, specialized organisms, scientific ecosystem validation, OAuth, collaborative editing, durable historical playback beyond bounded history, notifications and administrative control are not present. Do not present them as completed features.
