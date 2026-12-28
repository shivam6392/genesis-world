# GENESIS project status and evidence

Started 28 December 2026. This is a tested early developer alpha, not a production-scale service.

| Workstream | Status |
| --- | --- |
| Deterministic artificial life / single world | Implemented; 48×24 terrain, four founders, genetics, variation, reproduction, predator-prey, resource pressure, climate, hazards, caps and metrics |
| Persistent Node HTTP / SSE engine | Implemented; autonomous ticks and atomic file restart verified; optional PostgreSQL writer implemented, live PostgreSQL health verified |
| 3D frontend and private studio | Implemented; React/TypeScript build, Five frontend tests, actual API and preview smoke |
| GitHub repo | Public source at https://github.com/shivam6392/genesis-world |
| Open-source docs and launch | Prepared; public announcements not posted |
| Cloudflare Worker / D1 | Alternate request-driven adapter implemented, four mock tests; real D1 unverified |
| Render deployment | Free web and private PostgreSQL deployed; HTTPS, tick advancement, and 36-tick preview verified |
| Authentication, moderated global publishing | Not implemented; public guest mutations disabled by default |
| Multi-world simulation, competitions, replay, creator identity, notifications | Roadmap |

Public alpha: https://genesis-world-q10g.onrender.com · API health: https://genesis-world-q10g.onrender.com/api/health · GitHub Actions: https://github.com/shivam6392/genesis-world/actions/runs/52318555889

## Verification log — 28 December 2026

- Node server: 8/8 passed, deterministic replay, ecological constraints, persistence recovery, HTTP/SSE, validation and guest gate.
- Edge D1 mock: 4/4 passed; CAS, bounded catch-up, API/SSE and body validation. This is not a live cloud database test.
- Web: 5/5 Vitest tests passed; TypeScript and Vite production build completed.
- Local combined smoke: server-served compiled HTML, 72 initial creatures, 4 species, 1,152 terrain positions, independent tick advancement, private sandbox (36 ticks). No synthetic live counters.
- Fixed-seed microbenchmark (Node 24.24.0, Linux, seed 101042, 500 in-memory ticks): mean 1.27 ms, p95 3.24 ms, max 6.36 ms; peak 1,056 creatures; final 426, snapshot 160,217 bytes. Excludes IO, networking and concurrent clients. Results vary; not a production load benchmark.
- npm production dependency audit: 0 vulnerabilities reported for server and web at check time; not an independent security assessment.
- Desktop browser live dashboard and private sandbox verified; WebGL fallback used. Mobile visual, accessibility and load tests: pending; Docker not available on local environment.
- Public deployment: Render free compute sleeps after inactivity; free Postgres expires after 30 days. No claim of 24/7 service or indefinite world retention. Dedicated database with no public IP access; external billing resources not authorized.
- Production limitations and launch gates: see ROADMAP.md and SECURITY.md.
