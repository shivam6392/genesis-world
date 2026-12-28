# GENESIS City — implementation tracker

This tracks evidence separately from the ecology project ([PROJECT_STATUS.md](PROJECT_STATUS.md)).

| Workstream | Current status / evidence |
| --- | --- |
| Product direction | Defined: city, housing, verified-contribution recognition |
| Web world and construction | Implemented; 14 web tests passed at a45a1d2, production build passed, and live search-first city verified |
| Backend catalog, guest session, construction, interpretation, SSE | Implemented; server tests passed and local live guest construction lifecycle verified |
| City storage / durability | Atomic file / PostgreSQL CAS implemented; local restart verified; live Render PostgreSQL guest and construction verified |
| Native Unity client | Unity 6000.7.1f1 source and 5/5 Editor tests passed; Windows build produced, Android/iOS build modules not installed |
| GitHub sign-in/sync and reward ledger | GitHub OAuth app registered and configured privately; persistent account recovery, browser-bound one-time tickets, actual reward ledger and discovery implemented; live persistent login status verified; authenticated player leaderboard reports real verified contribution records. |
| Authenticated multiplayer | Planned; event stream alone insufficient |
| Architecture, API, asset documentation, rollout plan | Drafted in source |
| Production deployment and public URL | Public city and revised leaderboard/discovery deployed; 15 searches per IP per minute, bounded caching and upstream quotas |
| Promotion | Drafts prepared; not posted |

## Release evidence (update with actual outcomes)

- Commit/revision:
- Server tests and actual results: 32/32 local checks passed at a45a1d2, including reward scoring, OAuth replay prevention, city restart and public discovery limits; frontend had 14/14 tests.
- Browser build and visual verification: production bundle built; live guest plot 500 GC, placed wall 480 GC, version 2 verified; distinct tier homes visually inspected using labeled synthetic fixtures.
- Persistence restart and recovery results:
- API contract smoke tests: guest 500 credits, wall placement 480, move to floor 1, preview and removal all verified locally.
- Real GitHub authorization/merged PR reward checks:
- Native target builds/device checks:
- Performance/environment/results:
- Public HTTPS URL and independent health test:
- Cost/hosting limits: ₹0 initial hosting, free Render compute sleeps; free Postgres expires in 30 days; reassess before expiry.
- Open blockers and known limitations: additional live OAuth coverage, continuous GitHub sync, multiplayer presence, production moderation, Android/iOS modules and hardware tests.

Production claims require evidence above. No test counts, live URLs, hardware compatibility, registered users, or scale claims are inferred.

## City refresh: public discovery and progression

- Real leaderboard: only registered players; verified contribution XP and independent creative ranking. Public display name and country are opt-in, not inferred.
- Public GitHub username discovery: on-demand official public metrics generate an illustrative home, not actual property ownership, credit, or world ranking. Only explicitly declared recognized country-level locations are shown; otherwise Global.
- Roads occupy gaps between 20m plots spaced 24m; placement boundaries include rotation and floor validation.
- Existing ecology mode remains accessible. The revised Unity source compiled on the actual Windows laptop and 5/5 Editor tests passed. Standalone Windows build succeeded; mobile modules are not installed.

- Live API health: PostgreSQL, SSE. Username search, registered leaderboard and configured persistent GitHub login returned HTTP 200; public discovery uses official app-authenticated read-only GitHub API, respecting rate limit cooldowns.
- Web: https://genesis-world-q10g.onrender.com/#city ; CI: https://github.com/shivam6392/genesis-world/actions.

## Verified December 28 search-first release

- Revision `a45a1d2`: full-width city, optional construction drawer, no generic builder labels, Global opt-in leaderboard, zoom controls and local day/night.
- Live smoke: six consecutive requests for the same public username returned HTTP 200; cached results avoid duplicate upstream usage.
- New parcels use varied sizes; existing saved coordinates preserved. Backend 32 tests, web 14 tests, CI successful.
- Claude Sonnet design review used public code only. Its illustrated design is a review artifact, not production functionality; the next visual revision is pending validation.

## Night Observatory visual revision

- Claude Sonnet reviewed public revision `a45a1d2`; its interactive concept inspired the search-first visual redesign. This implementation preserves the existing authoritative data and city renderer.
- Implementation: layered obsidian glass, teal/amber accent colors, floating navigation, compact search lens, dedicated accessible property/leaderboard/build/discovery panels, mobile bottom sheets, keyboard focus and reduced-motion preferences.
- Verified before publication: 14/14 frontend tests, production build, React SSR markup, and standalone static isometric night fixture. Full browser/mobile layout verification remains pending.
