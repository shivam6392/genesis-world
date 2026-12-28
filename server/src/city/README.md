# Authoritative city service

The service is a bounded digital construction economy. It creates guest accounts with randomly allocated stable land ownership, 500 starting simulation credits, and opaque random 8-hour bearer tokens. Tokens are stored only as SHA-256 digests; logout revokes them. Expired guest sessions cannot recover their plot yet. Do not promise account recovery until a durable login flow is verified.

Each property is a 20 by 20 local plot, tiled in the public world with roads between. Positions refer to the asset center; x/z bounds include its rotated footprint. Floor indices 0–3 require position.y = floor × 3; rotation is upright and restricted to quarter turns, scale 0.5–2. A move keeps its original scale and costs no credits. Placing costs the listed price times max(1, scale.x × scale.z), rounded up. Removing refunds 25% of the paid amount rounded down. Surface tiles can overlap non-surface assets but duplicate surface types cannot intersect; the collision model is a floor-local axis-aligned footprint rather than a full 3D physics solver.

The public world contains plots and placements only. Guest records, balances, session digests and idempotency ledger are private. An authorized profile returns its own data. Construction actions validate ownership, transforms, supported asset IDs, extent, collision and funds server-side. Request IDs are durable and reject mismatched replays. Each account can make at most 256 distinct construction operations until ledger expansion. The city supports 64 plots and 120 placements per plot. Guest creation is limited to 3 per IP per minute, mutation to 30, reads to 180. This is an early abuse control and is not production-scale protection.

## API

- POST /api/city/guest — new guest (201)
- GET /api/city/world — public {plots,assets,version}
- GET /api/city/catalog — declarative catalog array
- GET /api/city/me — bearer required; {user,property,wallet,placements}
- POST /api/city/construction — bearer required; {placement,wallet,version}
- POST /api/city/interpret — rule-based placement suggestion, requires confirmation
- POST /api/city/logout — bearer required; revoke guest session
- GET /api/city/events — server-sent city snapshots, 3s reconnect and 15s heartbeat. Poll the world route for cross-process updates.

Use Authorization: Bearer TOKEN. The server-owned verified reward hook is not an API accepting client-provided rewards. It binds a verified numeric GitHub ID to one account, grants only bounded, deduplicated eligible merged PR awards retrieved by the server, and maintains its reward ledger inside the city transaction. OAuth configuration and successful live GitHub authorization must be independently verified. No network or GitHub activity is fabricated.

Persistence is atomic local file storage (one process only), or optional PostgreSQL row-version compare-and-swap through migration 002_city.sql. Multiple PostgreSQL writers use CAS retries; local file mode must not be shared across processes. Real PostgreSQL deployment is currently unverified. City events are same-process updates, not distributed pub/sub.
