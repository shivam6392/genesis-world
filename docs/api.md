# API reference · Initial contract

The server defaults to `http://localhost:3001`. Production should serve the same origin where possible and use HTTPS. This document describes the intended initial interface; verify actual endpoint responses against the current commit. JSON responses contain simulation data, not personal account records.

## Read endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Process/service health |
| GET | `/api/world` | Current authoritative world snapshot |
| GET | `/api/species` | Array of species and population metadata |
| GET | `/api/leaderboard` | Current population-based standings; not a fair tournament |
| GET | `/api/events` | Server-Sent Events stream of world snapshots |
| GET | `/api/schema` | Runtime trait and resource limits, supported diets |
| POST | `/api/species/preview` | Isolated, deterministic 36-tick trial; no global mutation |

### World snapshot (illustrative shape, not observed data)

```ts
type World = {
  worldId: string;
  tick: number;
  seed: number;
  season: string;
  weather: string;
  dayPhase: number;
  population: number;
  biodiversity: number;
  species: Species[];
  creatures: { id: string; speciesId: string; x: number; y: number;
               energy: number; generation: number; parentId?: string }[];
  history: { tick: number; population: number; biodiversity: number }[];
  events: { id: string; tick: number; type: string; message: string }[];
  terrain: { width: number; height: number;
             cells: { x: number; y: number; biome: string;
                      resource: number }[] };
};
type Species = {
  id: string;
  name: string;
  color: string;
  diet: "herbivore" | "carnivore" | "omnivore";
  population: number;
  genome: { speed: number; size: number; metabolism: number;
            fertility: number; resilience: number };
  description?: string;
  creator?: string;
  generation?: number;
};
```

Initial world dimensions: 48 × 24; coordinates x=0..47 and y=0..23. Do not assume fields introduced in future versions are always present. A missing creator field is not verified attribution.

## Submit species

`POST /api/species`, with `Content-Type: application/json`, accepts only the documented species properties. For local testing:

```bash
curl -X POST http://localhost:3001/api/species \
  -H 'Content-Type: application/json' \
  -d '{"name":"Azure Grazer","color":"#38bdf8","diet":"herbivore","description":"Small grazer with a resilient strategy.","genome":{"speed":1.1,"size":0.8,"metabolism":0.85,"fertility":0.75,"resilience":1.4}}'
```

The HTTP 201 response on success is the accepted species object with creator `Guest`; this is not verified identity. The same JSON to `POST /api/species/preview` returns a 36-tick private trial (`species`, `tick`, `population`, `events`, `note`) and never publishes. The leaderboard score is population × 10 + generation × 7 + peakPopulation; this favors established species and is not a balanced competition. The backend must enforce finite numeric values, format, bounds, request and population limits and the supported diet vocabulary; do not rely on frontend validation alone. Names are trimmed and 2–36 characters, begin with a letter and may contain letters, numbers, spaces and limited punctuation. Description is optional, plain text, up to 280 characters. The runtime validator is authoritative. All write requests may fail; the client should show the returned error and not assume success.

| Trait | Accepted range |
| --- | --- |
| speed | 0.5–3 |
| size | 0.5–3 |
| metabolism | 0.5–2 |
| fertility | 0.1–2 |
| resilience | 0.5–2 |

These are game-model parameters, not physical units. A trait change can have competing benefits and costs; no guaranteed optimal genome exists.

## Subscribe to the world

SSE delivers named events `world`; the browser can reconnect and fetch a fresh snapshot. In a same-origin frontend:

```js
const stream = new EventSource("/api/events");
stream.addEventListener("world", (event) => {
  const world = JSON.parse(event.data);
  render(world);
});
stream.onerror = () => {
  // Display reconnecting state, not fake live telemetry.
};
```

Close the stream when it is no longer needed. Server and proxy timeouts, client capacity and reconnection behavior must be tested before a production deployment. SSE observations are not command acknowledgments or a complete replay log.

## Versioning and trust

The initial API is experimental. Client-generated population numbers, creator IDs and leaderboard submissions are not trusted. Verified GitHub identities, session protections, moderated publishing, idempotent writes and replayable event history are public-alpha milestones.
