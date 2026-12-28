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

## Public ranking and property identity

GET /api/city/leaderboard returns the current pseudonymous accounts and leaderboard version, XP-based rank, independent builderRank (based on current distinct catalog assets, distinct categories, and milestone thresholds), verified contribution count from the deduplicated reward ledger, and property tiers. Repeated copies do not improve the builder diversity score. Builder milestones reward recognition, not spendable credits or GitHub XP. GitHub tiers are Starter 0 XP, Villa 100 XP, two-floor residence 300 XP, Tower 600 XP. These tiers are visual recognition and do not remove the normal construction permissions of noncoders. Public rankings and enriched plot metadata never reveal a private GitHub handle, guest token or wallet balance; only the private profile exposes a linked identity. No social identity is disclosed until an explicit future opt-in mechanism exists.

Placement aliases schemaVersion 1 + place_asset, move_asset and remove_asset are accepted alongside short names. Both normalize to the same idempotency fingerprint. Plot coordinates are upper-left world origins; local asset centers are added directly to the origin. Roads occupy only the four-unit gap between adjacent 20-unit plots. No existing plot was moved.

### Optional public profile and country rankings

POST /api/city/profile (bearer required) accepts displayName (optional plain text up to 40 characters), country (explicit uppercase ISO 3166-1 alpha-2 or GLOBAL), and required publicProfile boolean. It updates only the authenticated account and returns the private profile. Public names/countries are off by default and can be withdrawn at any time; nationality is not verified or inferred. GET /api/city/leaderboard?country=IN filters self-selected opted-in country while preserving global ranking positions. GLOBAL means all.

GET /api/city/discover?login=some-user is a public, on-demand GitHub preview, not a claim or a simulated player. It returns selected public profile metrics and public merged-PR search count, with an explicitly illustrative house tier (not verified XP), no location inference, no persistent row, no leaderboard entry, no plot, no credit. Results are cached only in bounded process memory for five minutes. API errors/limits return clear HTTP statuses. Tests mock GitHub; real external API availability/quotas may differ.

### Verified persistent GitHub sign-in

After OAuth verification, a server-only login hook looks up the stable numeric GitHub identity and recovers the corresponding account, land and credits across devices. An unknown verified identity gets one new property; a repeat login never creates another property. Up to three 8-hour sessions per linked account may coexist; old/expired sessions are revoked or trimmed. The hook accepts only a server-retrieved verified result and cannot be called directly by a client. Guest-only accounts still have no durable recovery after expiration unless linked before expiry.

### Irregular districts

New plot allocation uses deterministic, nonsequential parcel selection within four city districts. Each new plot has an irregular 14–20m width and depth and an offset within a 20m road-safe parcel; roads retain 4m corridors on the 24m lattice. The allocator skips every occupied parcel, including legacy plots. No migration moves or resizes existing plots or placements. Local coordinates remain relative to the actual plot origin. Rendering should anchor road coordinates to the parcel lattice and use actual property width/depth for placement and camera framing. The same authoritative rotated-footprint checks apply at every permitted floor.

### Discovery request budgets

Discovery allows 15 requests per IP per minute. Cache hits do not use the upstream budget; lookups are cached case-insensitively (up to 64 for five minutes) and overlapping requests for the same username share the same upstream operation. At most 2 new lookups run concurrently. A rolling process-wide budget permits 20 newly initiated upstream lookups per 60 seconds using configured GitHub application credentials, or 8 without credentials. GitHub response cooldowns and retry/reset headers are honored, with Retry-After provided to clients on rate-limit responses. These are process-local controls; for horizontally replicated application instances add a shared distributed limiter before scaling. The provider's quotas are never bypassed.
