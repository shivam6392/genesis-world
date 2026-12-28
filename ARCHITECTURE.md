# Architecture

## Product boundary

GENESIS models a fictional, discretized ecosystem using computational rules inspired by evolutionary ecology. It is not a biological prediction model, proof of natural selection in a real population, or a general agent execution environment. Weather, genetic inheritance, traits and resource consumption are simplified and should be documented as such.

The initial design uses **authoritative server ticks**: a deterministic engine owns all simulation state and events, while clients observe state and submit validated commands. No individual browser is the source of truth.

## Runtime topology

```mermaid
flowchart TB
  Browser["Browser: React + Three.js"] -->|"GET /api/world /species /leaderboard"| API["HTTP API"]
  Browser -->|"POST /api/species (bounded data)"| API
  Browser <-->|"SSE world events / reconnect"| Stream["Snapshot stream"]
  API --> Gate["Validation, bounds, rate controls"]
  Gate --> Engine["Tick engine: one writer"]
  Engine --> Terrain["Seeded grid, resources and climate"]
  Engine --> Population["Species, individuals, inheritance and behavior"]
  Engine --> History["Bounded history and events"]
  Engine --> Checkpoint["Atomic local state checkpoint"]
  Engine --> Stream
  Checkpoint -.-> Future["Optional PostgreSQL snapshot / future command log"]
```

Node 24 and a browser-based renderer keep the deployment footprint small. Unity and Unreal Engine are not needed to use or contribute to the web application. Graphics must not change simulation results. A fallback view should remain usable without WebGL.

## State model and simulation

The engine evolves state at fixed logical ticks. Initial state and randomness must derive from a seed, and accepted species commands must be applied in a stable order. Deterministic replay requires a fixed engine version and persisted or reconstructed RNG state; storing periodic snapshots is **not** equivalent to a complete replay log.

Proposed model:

- Terrain: a 48 × 24 grid with coordinates x=0..47 and y=0..23; locations have a biome and finite resources. The planet view maps the grid to a stylized globe. Terrain should be described as procedural and schematic, not photorealistic Earth cartography.
- Species: identifier, display name, color, dietary strategy, trait defaults and description. The API's accepted trait ranges are documented in the manifest schema.
- Individuals: stable identifier, species identifier, grid position, energy and generation; mutation and inheritance alter bounded traits over generations.
- Environment: discrete tick, climate/season/weather, day phase and resource renewal.
- History: compact samples of population and biodiversity; event types and descriptions summarize notable changes.
- Competition: resource use and predator/prey interactions may produce extinction, adaptation and emergent variation. Survival depends on model choices, seed and initial conditions.

Ecology experiments should compare multiple seeds and report both initial conditions and engine version. Cap entity counts, per-tick work and history; avoid unbounded loops and user-supplied behavioral code.

## Durable data model and future PostgreSQL expansion

The initial file checkpoint is intentionally simple and suitable only for a single server with a durable volume. An optional PostgreSQL adapter is also present in source: `server/migrations/001_world.sql` defines the singleton `genesis_world_state` table (world_id TEXT primary key, version INTEGER, tick BIGINT, snapshot JSONB, updated_at TIMESTAMPTZ). The adapter uses a dedicated connection and session advisory lock for one writer; a disconnected writer fails rather than continuing with ambiguous state. Database connection, migration, recovery and failure behavior require actual integration testing before production. The following additional normalized tables are a proposed migration design, **not implemented database infrastructure**.

| Table | Key | Main fields and relationships |
| --- | --- | --- |
| users | UUID | verified provider subject, handle, role, created_at; private identity mapping |
| worlds | UUID | slug, seed, engine_version, last_tick, publication_state |
| species | UUID | world_id FK, creator_id FK, immutable manifest version, manifest JSONB, publication status |
| world_commands | world_id + sequence | accepted tick, command JSONB, actor FK, idempotency key |
| world_snapshots | world_id + tick | engine_version, checkpoint JSONB or object ref, state hash |
| population_samples | world_id + tick + species_id | population, optional aggregates |
| lineage | UUID | species_id, parent(s), generation/tick, immutable genome or event reference |
| moderation_cases | UUID | target, reason code, status, reviewed_at and restricted notes |

Use one world owner per simulation partition (lease or fencing token), transactions for durable commands and checkpoints, unique idempotency constraints and explicit schema migrations. Start with no Redis requirement; introduce a broker/cache only after measured pressure. The browser may reconnect and receive current authoritative state; future replay requires persisted command/event logs rather than trusting client data.

## Scaling, failure and integrity

- **One process, one world writer:** never mount the same local state file read-write across replicas. A restart should restore the last valid checkpoint. A sleeping host does not automatically mean the simulation kept evolving.
- **Bounded workload:** enforce limits on creatures, species, map size, snapshot frequency, SSE clients and mutation attempts. Use spatial bins or grid indexing for local interactions. Benchmark actual representative worlds; avoid claiming scale by extrapolation.
- **Read models:** separate rendering from tick progression. Rate-limit and coalesce snapshots; prefer compressed or incremental messages only after measuring bandwidth.
- **Horizontal growth:** partition by world with independent workers, use authenticated commands in a durable queue, introduce a dedicated read API only when necessary. Planet migration is a future cross-partition transaction protocol.
- **Security:** accept declarations only; no dynamic code evaluation, arbitrary network targets or executable community uploads. Authentication and moderation are required ahead of verified public publishing, tournaments and permanent attribution.

## Operations and scientific review

[Deployment and rollback](docs/deployment.md) defines release gates. [Security policy](SECURITY.md) describes trust boundaries. Benchmark, compatibility and recovery evidence belongs in [PROJECT_STATUS.md](PROJECT_STATUS.md). For scientific collaboration, publish engine revisions, parameter ranges and seed sets rather than sensational interpretations of a single run.
