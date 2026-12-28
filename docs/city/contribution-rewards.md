# GitHub rewards: integrity, identity and privacy

## Principles

Real contributions, not artificial activity. Stars, followers, repository counts, raw commit counts, meaningless formatting, self-merged spam and duplicated work are not reliable measures of impact. A reward should recognize genuine accepted work without requiring contributors to spend money or disclose private repositories.

**Current boundary:** guest credits are simulation currency only. No GitHub-derived points or OAuth sign-in are verified unless the actual account flow and reward checks are implemented and tested.

## Proposed verification and scoring

Start with an opt-in public-contribution program. The following is a policy proposal, not an implemented scoring service.

| Evidence | Proposed award |
| --- | ---: |
| Unique, eligible PR merged into an independent public project's accepted default branch | 100 credits |
| Human-reviewed substantive milestone or merged GENESIS contribution | 40–150 credits, according to transparent rubric |
| Open, approved-but-unmerged, draft, duplicate, reverted for abuse or spam submission | 0 |
| Star, issue spam, arbitrary commits, self-merged fork activity | 0 |

Do not use lines of code as a proxy for value. Exclude bot accounts and gaming; allow manual review of legitimate collaboration or monorepos. Record rule version and explain every award. Cap total automated awards in a rolling window, with human appeal or review for unmatched evidence. These are design defaults for testing, not economic guarantees or claims of existing rewards.

### Verification workflow (planned)

1. Obtain explicit authorization for a GitHub identity and link its immutable account ID, rather than trusting a typed handle.
2. Receive an opted-in public PR URL or search public records for candidate merged PRs. Treat candidates as unverified until canonical PR/repository evidence is fetched through GitHub's official API.
3. Check author account ID, merge status/time, base repository and branch policy, and excludes. An independently accepted change may use squash/rebase; do not require original commit SHA to appear unchanged.
4. Store canonical PR ID, public URL, author ID, base repository identity, factual merge evidence, verdict and ruleset version. Do not persist entire PR bodies or source code in player profiles.
5. Award through an atomic ledger with a unique constraint on the canonical PR ID and player/rule relationship. Repeated refreshes cannot mint credits. For correction, append a compensating transaction instead of rewriting history.
6. Provide a factual explanation and appeal process if the automated policy rejects meaningful work. Never automatically open PRs, create commits or manipulate contributions to increase game rewards.

## OAuth, privacy and API access

Prefer the minimum public-read scope. GitHub documents that an OAuth request without scopes grants public read access; no private-repository access, write scopes or email permission is needed for this design. For a GitHub App, choose only the relevant read permissions. The authorization and callback should use HTTPS, CSRF-protected state, precise redirect registration, and server-side token exchange. Use secure short-lived app sessions; protect native redirects and never put an OAuth client secret in a native or web bundle.

Use the official GitHub API and observe its rate-limit headers and secondary limits. Queue and deduplicate verification; cache stable public merge metadata and apply exponential backoff or the published retry delay. Never circumvent a rate limit with account rotation, proxies or fabricated activity. User sign-in does not imply permission to retrieve every private item.

Record minimally necessary identity and evidence. Explain what will appear publicly, provide profile/visibility controls and account unlink/deletion mechanisms. Clear or revoke stored GitHub tokens on unlink; separate retained anonymized transaction records from account identifiers where practical. No collection of private repositories, email addresses or exact activity not needed for rewards.

Official documentation:
- [OAuth app scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)
- [OAuth authorization flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [Pull request API](https://docs.github.com/en/rest/pulls/pulls)
- [GitHub API limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
