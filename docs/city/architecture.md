# City architecture

## Design goals

One authoritative server, two interchangeable client families, a modular city domain and an independent ecology laboratory. The browser (React/Three.js) provides accessible entry; Unity is intended as a high-fidelity native client with platform-specific controls. The server, not either renderer, owns accounts, reward balances, land ownership, placement constraints, transactions and world state.

```mermaid
flowchart LR
    Web["Web city client"] --> API["Node city API"]
    Unity["Unity native clients — planned"] -.-> API
    API --> Validation["Bounded construction validation"]
    Validation --> World["Authoritative city state"]
    World --> Local["Local durable state"]
    World -.-> PG["Production PostgreSQL"]
    API --> SSE["World event stream"]
    SSE --> Web
    OAuth["GitHub OAuth — planned"] -.-> Identity["Verified identity"]
    Identity -.-> Ledger["Verified contribution reward ledger"]
    Ledger -.-> Validation
    API --> Ecology["Existing ecology subsystem"]
```

## World representation and gameplay

- Grid or parcel coordinates define where assets may appear. Rendering units must be deterministic and independent of camera position.
- Buildings and world assets refer to server-owned catalog entries, not arbitrary client-provided code, file paths or prices.
- Construction requests require a session, eligible placement, permitted catalog entry and sufficient funds. Validation must complete before any change is persisted.
- Guest sessions demonstrate building mechanics using clearly disclosed game credits; a guest does not establish identity or receive GitHub recognition.
- A textual construction assistant may interpret permitted building requests into bounded proposed actions. It must not execute arbitrary commands, access private data, or claim an AI provider is connected if it is not. Users review a proposed build before submission.
- Server event streams convey synchronized state to spectators. Event streams alone do not provide full multiplayer identity, ownership locks, chat, trade or fair competition.
- Housing interiors, street networks, parks, districts, terrain and weather should share geometry units and catalog metadata. High-fidelity assets are a staged milestone, not a claim that all structures are photorealistic.

## Storage

Inspect the server implementation for the current persistence mechanism. The production data model below is proposed and must not be described as deployed or migrated unless test evidence confirms it.

| Entity | Key / notable fields |
| --- | --- |
| users | UUID; unique github_user_id BIGINT nullable; display_name; created_at; deletion status |
| sessions | token hash PK; user_id FK; expiry; last_used; revocation time |
| worlds | UUID; seed; bounds; revision; updated_at |
| plots | world_id + parcel key; owner_id; geometry; reservation version |
| catalog_items | stable item ID + version; type; footprint; price; asset-manifest ID; published flag |
| structures | UUID; world_id; plot_id; builder_id; catalog version; position; orientation; created_at |
| reward_events | UUID; user_id; github PR node_id or verified canonical ID; source URL; ruleset version; signed points; unique source key |
| transactions | UUID; actor; item; debits/credits; idempotency key unique per actor; world revision |
| asset_manifests | ID; author attribution; license; source URL; content hash; moderation decision |
| moderation_actions | ID; actor; target; reason; timestamp; appeal status |
| outbox | event ID; world revision; audience; payload; delivery status |

Persist the durable balance transaction, accepted placement and outbox event atomically. Never deduct twice on repeated requests; use an idempotency key and optimistic world revision. Use unique parcel/placement constraints or row locks to resolve simultaneous builds. Assign one authoritative writer per world, retaining fencing/lease metadata if distributed later. Snapshot reads can move to replicas only after consistency requirements are tested.

Store OAuth client secrets outside source/version control. Store access tokens only if necessary, encrypted with a revocable retention policy; never expose them to a renderer. A future Unity client should exchange an app-specific short-lived token via a controlled sign-in flow, not embed GitHub credentials.

## Scale incrementally

Start with a single service and a durable volume or database. Instrument construction latency, transaction failures, event connections, frame time, snapshots, CPU/memory and asset transfer sizes. Separate rendering CDN from authoritative state. Introduce sectors/chunks, level-of-detail, object instancing, background mesh loading, event deltas, queues and caching when measured constraints justify them. A public service requires HTTPS, backup restore testing, resource caps, abuse mitigation, monitoring alerts and a documented rollback procedure.
