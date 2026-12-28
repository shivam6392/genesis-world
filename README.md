# GENESIS · Build Your Digital World

**Your real-world contributions build your virtual world.**

[Explore GENESIS City](https://genesis-world-q10g.onrender.com/#city) · [City documentation](CITY.md) · [Unity source](unity) · [City implementation tracker](PROJECT_STATUS_CITY.md). The previous ecological simulation is preserved as the Observatory. City guest credits and real GitHub rewards are distinct.

GENESIS is an open-source, browser-first artificial-life project. Instead of treating a simulation as a disposable play session, GENESIS is designed around a shared, continuously evolving world where community authors can contribute reproducible species definitions and observe the ecological consequences.

> “I created a digital planet. Now the entire internet decides what evolves on it.”

![Status](https://img.shields.io/badge/status-early%20development-14b8a6)
![License](https://img.shields.io/badge/license-MIT-blue)
![Node.js](https://img.shields.io/badge/Node.js-24-43853d)

## Live developer alpha

[Enter GENESIS](https://genesis-world-q10g.onrender.com) · [API health](https://genesis-world-q10g.onrender.com/api/health) · [CI verification](https://github.com/shivam6392/genesis-world/actions/runs/52318555889). Free hosting may sleep; no 24/7 guarantee.

## Explore

- **The Observatory** — an interactive planetary view, ecosystem telemetry, climate, population and biodiversity.
- **The Creation Studio** — define a creature's appearance, diet and quantitative traits without writing server-side code.
- **The Species Atlas** — explore populations, genome parameters and contributions.
- **The Evolution Ledger** — observe population trends and ecological events.
- **The Community** — contribute via GitHub with an auditable trail of proposed changes.

These are the implemented early-alpha product surfaces. A build, a successful test, or a local demo does not establish a production service, claimed active users, scientific validity, or independent 24/7 uptime. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for release evidence and [ROADMAP.md](ROADMAP.md) for the remaining capabilities.

## Quick start (local development)

Requirements: Node.js 24, npm and Git. Use a recent desktop or mobile browser; WebGL enables the richest visualization.

```bash
git clone https://github.com/shivam6392/genesis-world.git
cd genesis-world
npm ci --prefix server
npm ci --prefix web
```

Start the server and frontend in separate terminals:

```bash
npm --prefix server start
npm --prefix web run dev
```

Open the URL printed by Vite (typically http://localhost:5173). The backend defaults to port 3001; the development frontend forwards API calls to it.

```bash
curl http://localhost:3001/api/health
curl http://localhost:3001/api/world
npm --prefix server test
npm --prefix server run bench
npm --prefix web test
npm --prefix edge test
npm --prefix web run build
```

For deployment, backups and operational constraints, see [docs/deployment.md](docs/deployment.md). Node is used for simulation and API authority; the browser visualizes that state. No Unity installation is required.

## A different kind of contribution

A new species can start with a small declarative manifest. Its traits enter the same constrained ecological system as other species; it cannot execute JavaScript, shell commands, web requests, or arbitrary plugins on the server.

```json
{
  "name": "Azure Grazer",
  "color": "#38bdf8",
  "diet": "herbivore",
  "description": "A small, resilient grazer that trades speed for survival.",
  "genome": {
    "speed": 1.1,
    "size": 0.8,
    "metabolism": 0.85,
    "fertility": 0.75,
    "resilience": 1.4
  }
}
```

Read [the contributor guide](docs/contributors.md), [species definition schema](docs/species.schema.json), [API reference](docs/api.md) and [CONTRIBUTING.md](CONTRIBUTING.md). Do not assume a species will survive: outcomes are resources-, environment- and population-dependent.

## Architecture

```mermaid
flowchart LR
  B["React / Three.js browser"] -->|"REST: read or submit species"| H["Node HTTP server"]
  H -->|"validated commands"| E["Authoritative simulation engine"]
  E -->|"bounded ticks / seeded PRNG"| W["Terrain, organisms, ecology"]
  E -->|"atomic checkpoints"| D["Persistent state"]
  H -->|"SSE world snapshots"| B
  E -.-> F["Future: world partitions + durable database"]
```

The public protocol is data, not user-provided executable code. The project starts with a bounded single-authority simulation. Local autonomous ticks are verified; the Render free alpha blueprint uses a private PostgreSQL database, but free hosting sleeps and the free database expires after 30 days. The alternative Edge/D1 adapter is request-driven, not continuously active. Partitioned worlds remain future work. [Architecture and scientific limitations](ARCHITECTURE.md).

## What's next?

GENESIS aims to support multiple persistent worlds, authenticated creator attribution, moderated publishing, replayable evolutionary lineages and honest competitive experiments. Identity verification, production operations, abuse-resistant ranking, research calibration and community operations remain distinct engineering milestones rather than promises that a prototype already satisfies.

- [Roadmap](ROADMAP.md)
- [Project status and release gates](PROJECT_STATUS.md)
- [Research landscape](docs/research.md)
- [Security](SECURITY.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Changelog](CHANGELOG.md)

**Maintainer:** Shivam Dwivedi. Contributions are welcome under the [MIT license](LICENSE).
