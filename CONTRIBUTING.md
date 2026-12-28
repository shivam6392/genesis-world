# Contributing to GENESIS

We welcome developers, artists, ecology enthusiasts, teachers, data scientists and curious creators. The goal is a shared artificial-life world, not a race for GitHub activity.

## Start here

1. Read the [README](README.md), [architecture](ARCHITECTURE.md), [roadmap](ROADMAP.md), [community rules](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md).
2. Use the issue tracker to find an unclaimed task or propose a concrete change. Discuss large changes before committing to a design.
3. Fork the repository, create a focused branch, make a small reviewable change and add tests.
4. Run the relevant server tests and frontend build locally. Reproduce the reported behavior and describe the expected result.
5. Open one pull request per coherent change. Include before/after behavior, how you tested it and any limits. Disclose generated assets or significant AI assistance if it affects review or licensing.
6. Respond respectfully to maintainers' feedback. Do not open repetitive or automated bulk pull requests.

## Species contributions

Use the [declarative species schema](docs/species.schema.json) and [walkthrough](docs/contributors.md). The manifest is not a script. Do not include embedded URLs, remote asset fetches, code, executable payloads or secret information.

For a new species propose the ecological role, trait tradeoffs and expected weakness, with a seed or repeatable test where possible. A single unusually favorable seed is not evidence that a species is balanced. Prefer original visual assets or properly licensed media with clear provenance.

Public submissions should only grant lasting creator attribution after identity and authorship have been verified. Until that system exists, Git commits and reviewed PRs are the source of contribution credit; anonymous in-app submissions are not proof of identity.

## Code standards

- Keep the simulation deterministic for a fixed seed and ordered input sequence.
- Cap runtime, loops, population, request sizes and outbound work. Avoid arbitrary contributor-supplied code execution.
- Validate data at the trust boundary; do not trust client-side simulation results.
- Preserve accessibility and responsive behavior. Keep keyboard operation available.
- Tests should detect errors, not simply repeat implementation assumptions.
- Include migrations and backup/recovery notes when altering persistent state.
- Never commit secrets or private datasets.
- Do not claim a feature, performance improvement or production deployment without evidence.

## License and review

By submitting a contribution you agree to license your contribution under the repository's MIT License and affirm that you have the right to contribute it. Supply third-party asset licenses and notices where required. We cannot guarantee acceptance, tournament ranking, or a commercial reward.

Report suspected security problems privately using the instructions in [SECURITY.md](SECURITY.md), rather than including reproduction details in a public issue.
