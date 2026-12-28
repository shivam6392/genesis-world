# Deployment and operations

## Recommended progression

1. **Local first:** install dependencies, run tests, build frontend, run the backend, verify the actual UI and API together. A persistent state file on a local disk demonstrates restart recovery, not high availability.
2. **Staging preview:** deploy an actual revision over HTTPS. Serve compiled frontend and API same-origin when supported by the selected Node host; alternatively serve the frontend separately with an explicit API origin. A frontend-only Pages, Vercel or Cloudflare Pages deployment cannot keep an authoritative simulation running.
3. **Public alpha:** require durable storage, verified user authentication or read-only access, abuse controls, moderation, backups/restore, alerting, and a working rollback.

## Hosting decision matrix

| Candidate | Strength | Important limitation |
| --- | --- | --- |
| GitHub Pages / static frontend | Low-operational-cost static assets | No authoritative Node server or background worker; local sandbox is not persistent shared simulation |
| Vercel/Cloudflare frontend | Good CDN and static client delivery | Verify function, websocket/SSE, duration and worker constraints before selecting a server runtime |
| Render / Railway | Container/Node service; convenient deployment | Inspect actual free/paid limits, sleep policy, disks, database retention and billing settings. Do not treat transient disk as durable. |
| Google Cloud Run | Container deployment with traffic-driven scale | A scale-to-zero request service does not provide guaranteed continuous processing. Verify CPU allocation, instance configuration, database durability and billing before use. |
| Supabase / Neon | Managed PostgreSQL for the optional singleton checkpoint adapter; future commands | A database alone is not a world worker. Set `DATABASE_URL` securely and use a dedicated connection mode supporting session locks; do not use transaction-mode pooling for this writer. Verify access limits, pause/retention policies and spend caps. |
| Existing always-on machine | Single bounded worker and persistent volume | Requires user-approved availability/security; laptop sleep interrupts progression. |

No provider account, domain, billable service, external credential or paid resource is assumed. Check current provider terms and costs at selection time. Never evade idle or quota controls via scheduled artificial traffic. A sleeping free-tier demo must clearly label last confirmed tick and downtime.

## Production configuration

- Store deployed secrets in the provider's environment/secret system. Use a generated session key and an exact OAuth callback if enabling future authentication. Do not put credentials in frontend bundles.
- Set public hostname and allowed client origin to the deployed HTTPS service; use the documented environment-variable names in the current source.
- Mount a durable directory for server state. Restrict file access to the service user.
- One authoritative process per world. Disallow autoscaling multiple writers onto a shared local file. For future horizontal scaling, adopt transactional database checkpoints and fencing.
- Enforce request-body limits, per-identity and per-IP rate limits, connection caps and bounded tick computational budgets.
- Ensure public unauthenticated write access stays disabled or safely bounded; before inviting public creator publishing, implement OAuth + moderation and verified attribution.
- Use structured logs, redact private values, expose only minimal health metrics and review provider egress settings.
- Verify that SSE passes through the proxy without indefinite buffering and reconnects cleanly. WebSocket support is a future transport choice, not implied by SSE.

## Backups, monitoring and recovery

Take a checkpoint before each release, keep versioned backups according to an explicit retention schedule, and test restore using a copy. Validate snapshot version, shape and seed. Never silently replace an unreadable state and call recovery successful. If restore is not possible, pause or operate read-only and announce data loss honestly.

Track actual process health, logical tick progress, checkpoint age, population, rejected writes, queue/connection pressure, p95 API latency, tick duration and memory. Set alerts against measured acceptance baselines. Report outages and downtime rather than claiming continuous evolution regardless of host status.

## Rollback

1. Stop new writes and record the last consistent tick and deployed revision.
2. Snapshot the current state to a controlled backup location.
3. Restore a compatible service revision and compatible checkpoint or run the documented migration.
4. Start exactly one world writer; confirm health and tick progression.
5. Re-enable writes only after verifying representative requests and the browser display.
6. Document any rolled-back commands or lost ticks.

## Evidence and cost

Record the deployed revision, endpoint URLs, verified timestamp, storage and CPU/RAM allocation, provider quote/plan, configured monthly spending limit, storage/egress costs, uptime constraints and tested backup/rollback outcome in [PROJECT_STATUS.md](../PROJECT_STATUS.md). Until provisioning is confirmed, cost is unknown; zero confirmed external spend is not an assurance of zero future cost.
