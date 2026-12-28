# Contributor guide

## Your first species: from concept to ecological experiment

1. Pick a role. A grazer depends on resources; a hunter depends on prey; a generalist has a broader diet. Create a creature with a plausible ecological niche.
2. Choose a readable name and original color. Describe what you expect to improve and what you expect to sacrifice.
3. Adjust the five genome controls inside their allowed ranges. Start with small changes rather than maximizing every trait.
4. Submit the manifest to a local development world and observe a fixed number of logical ticks. Record seed, engine revision and starting condition.
5. Compare the same manifest across multiple seeds. Record final population, extinction events and any unexplained results. Do not cherry-pick the most successful run.
6. Propose your species in a reviewable PR. Include the manifest, reproducible evidence and interpretation; do not request live global introduction without moderation.

See [species.schema.json](species.schema.json) and [api.md](api.md). The runtime validator is authoritative.

## Contribution paths

- **Creator:** design bounded species manifests and balanced challenge scenarios.
- **Scientist:** improve models, document assumptions and compare repeatable seed sets.
- **Developer:** extend simulation modules, improve performance, accessibility and recovery with tests.
- **Artist:** submit original or compatible licensed assets with attribution; prioritize accessibility and mobile performance.
- **Documentarian:** add local tutorials, definitions, accessible guides and verified screenshots.
- **Community member:** report bugs, propose interesting challenges, review honestly and welcome new contributors.

## Suggested good first issues (maintainer may publish)

1. Add three diverse seed scenarios and verify the same accepted command sequence reproduces identical results.
2. Improve keyboard focus and accessible labels for species input controls.
3. Create a contrasting color palette that works for common color-vision differences.
4. Add a documented, deterministic comparison experiment for a grazer and an omnivore.
5. Build an extinction-event explanation card linked to the exact tick and affected species.
6. Test restart recovery after a simulated truncated state file using a local fixture.

No issue is assigned until a maintainer confirms. Do not create bots to mass-submit contributions or generate artificial engagement. For more substantial work, discuss the [roadmap](../ROADMAP.md) and [architecture](../ARCHITECTURE.md).
