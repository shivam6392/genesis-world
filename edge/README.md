# GENESIS Cloudflare Worker + D1 public preview

This is an alternate deployment adapter, not the always-active Node.js simulation server. It uses the identical deterministic artificial-life engine in `../server/src/engine.js`.

## Deployment contract

Bundle `worker.js` together with the engine using a Worker-compatible ES module bundler. Export the default object or dispatch `/api/*` to `handleApi(request, env)` from a frontend asset handler. Apply `migrations/0001_world.sql` before first request. Bind your D1 database as `DB` (or `GENESIS_DB`). No other dependencies or credentials are required.

Optional Worker variables: `WORLD_SEED` (default 101042), `TICK_MS` (default 1400; allowed 100–60000), `WEB_ORIGIN` for a single explicitly allowed separate frontend. For same-origin deployment no origin override is required.

## Runtime behavior and limitations

A single D1 row persists a JSON snapshot, revision counter and logical advancement timestamp. Initialization is idempotent and each mutation is protected by an optimistic version comparison, so racing requests cannot overwrite a newer state. On conflict the Worker returns the committed winner without recomputing. Existing corrupt state fails closed.

**This is request-driven, not an always-on server.** The universe catches up by at most eight elapsed simulation ticks per world/species/leaderboard/event request. Idle periods accumulate backlog, and subsequent demand can reduce it over time. Health queries do not advance the simulation. If nobody visits, nothing runs. There is no cron, Durable Object, or worker executing independently of visitors, no exact wall-clock catch-up guarantee, and no claim that this meets GENESIS's long-term continuous simulation objective. Responses expose `simulation.mode`, `simulation.backlogTicks` and `simulation.advancedTicks`; health exposes those same fields at top level.

`GET /api/events` sends one standards-compatible SSE world snapshot and then closes, with a four-second reconnect setting. It is polling via reconnect, not a live persistent socket. Private preview uses the same engine for eight ticks, not the Node adapter's 36 ticks; it cannot alter the global universe. Global publishing returns 403 pending authenticated moderation. The API is otherwise contract-compatible with the Node adapter.

The pure engine has global caps (1,200 creatures, 64 species, 180 history records, 80 events). This adapter rejects serialized state larger than 1.5 MB and streaming request bodies above 8 KiB. Worker CPU and D1 quota restrictions can still cause errors, especially at higher populations or frequent reconnects. The current adapter does not include distributed per-client rate limiting; rely on platform request limits and configure infrastructure rate limits before a broader launch. Independent demand from multiple spectators is bounded per request, not globally per minute. Public deployment should be monitored for CPU, database write and response bandwidth usage. No paid resources were created here.

## Verification

`npm test` runs four Node mock-D1 tests covering bounded catch-up, deterministic recovery, optimistic compare-and-swap conflict, read APIs, SSE, private preview, origin checks, body size policy, invalid species, missing store and corrupt snapshot rejection. Real Cloudflare runtime/D1 integration and its resource quotas are not covered by the mock tests.
