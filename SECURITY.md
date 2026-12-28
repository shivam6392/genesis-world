# Security policy

GENESIS is an early-stage simulation platform. A local development build is not a security-audited, production multi-tenant service.

## Report a vulnerability privately

Use GitHub's Security tab and **Report a vulnerability** if private vulnerability reporting is enabled. If it is not, contact a maintainer privately through a verified project channel, or file a minimal public issue requesting a private contact method **without disclosing exploit details**. Never include passwords, session tokens, affected users' private data or exploit payloads in a public issue.

Please share a concise description, affected version or commit, observed impact and safe reproduction steps using a local test instance you control. Avoid probing the live service, accessing other users' data, causing outages or bypassing third-party safeguards. There is no promised bounty or guaranteed response time.

## Security model and deployment gates

| Control | Principle | Release gate |
| --- | --- | --- |
| Species publishing | Accept only bounded, declarative data | Schema enforcement and rejection tests |
| Simulation | Single authority, stable ordering, caps on resources | Determinism, bounded-population and recovery tests |
| HTTP | Content type, size and method constraints, explicit origins, rate limits | API tests; review reverse proxy and trust settings |
| Accounts | No false claims of verified identity; no trusting display names | GitHub OAuth, server sessions, RBAC and CSRF defenses before public creator publishing |
| Persistence | Validate restored snapshots and checkpoint atomically | Corrupt-state, restart and restore rehearsal |
| Dependencies | Lock dependencies, review provenance and advisories | CI clean install, dependency scan, human review of critical findings |
| Privacy | Collect only necessary account data; no secrets or personal details in public snapshots | Privacy controls, retention rules and deletion workflow |
| Operations | HTTPS, logs without secrets, resource and spend caps | Health checks, alerts, backups, rollback and staging smoke tests |

Experimental features need explicit review before public exposure; local development should bind to loopback. Do not give a demo unrestricted cloud permissions. GitHub OAuth credentials and database URLs belong in provider secret stores, never tracked files or client bundles. Rotate exposed credentials and revoke unnecessary access.

## Supported versions

Development versions are supported on a best-effort basis. A formal supported-release policy will follow the first tagged, verified release. This repository does not claim a security certification or completed penetration test.
