# GENESIS City — implementation tracker

This tracks evidence separately from the ecology project ([PROJECT_STATUS.md](PROJECT_STATUS.md)).

| Workstream | Current status / evidence |
| --- | --- |
| Product direction | Defined: city, housing, verified-contribution recognition |
| Web world and construction | Implemented, 10 web tests passed (five city + five ecology); production build passed; live browser verification pending |
| Backend catalog, guest session, construction, interpretation, SSE | Implemented; server tests passed and local live guest construction lifecycle verified |
| City storage / durability | Atomic file / PostgreSQL CAS implemented; local restart verified; live PostgreSQL city verification pending |
| Native Unity client | Unity 6000.7.1f1 source present, metadata and static checks passed; editor build not yet verified |
| GitHub sign-in/sync and reward ledger | OAuth flow and bounded reward ledger implemented; mocked tests pass. Real provider setup blocked on registration, no live rewards. |
| Authenticated multiplayer | Planned; event stream alone insufficient |
| Architecture, API, asset documentation, rollout plan | Drafted in source |
| Production deployment and public URL | Existing Render deployment retained; city release verification pending |
| Promotion | Drafts prepared; not posted |

## Release evidence (update with actual outcomes)

- Commit/revision:
- Server tests and actual results: 18/18 local checks passed, including reward scoring, OAuth replay prevention and local city restart; frontend has 10/10 tests.
- Browser build and visual verification: production bundle built; visual QA pending.
- Persistence restart and recovery results:
- API contract smoke tests: guest 500 credits, wall placement 480, move to floor 1, preview and removal all verified locally.
- Real GitHub authorization/merged PR reward checks:
- Native target builds/device checks:
- Performance/environment/results:
- Public HTTPS URL and independent health test:
- Cost/hosting limits: ₹0 initial hosting, free Render compute sleeps; free Postgres expires in 30 days; reassess before expiry.
- Open blockers and known limitations: provider registration, durable account recovery, continuous GitHub sync, multiplayer presence, production moderation, Android/iOS modules and hardware tests.

Production claims require evidence above. No test counts, live URLs, hardware compatibility, registered users, or scale claims are inferred.
