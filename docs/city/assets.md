# Artist and asset contribution guide

## Scope

Contribute buildings, furniture, modular walls, doors, windows, floors, street lights, roads, trees, parks, terrain materials, props or original UI icons. A high-quality asset should be reusable across web and native clients rather than depending on one bespoke showcase.

## Proposed workflow

1. Open an issue describing the intended catalog item and references to original or explicitly licensed material.
2. Submit lightweight preview, source file where available, and exported neutral format (prefer glTF/GLB for shared 3D; PNG/WebP for preview or textures).
3. Include the manifest example below. Include textures, required attribution and source URLs; avoid unnecessary personal information.
4. Maintain consistent meters-based scale, a documented pivot, PBR material conventions, collision proxy and footprint. Provide lower-detail variants for mobile/web.
5. Validate dimensions and file size; check for missing/external dependencies and unsupported embedded scripts. Review appearance, collision, performance and license before inclusion.
6. Publish a catalog entry only after maintainers accept the asset and register it server-side. Never load arbitrary remote URLs or executable code submitted by contributors.

Example manifest (proposed contributor format; validate against `asset.schema.json` before integration):

```json
{
  "id": "modern-house-alpha",
  "title": "Modern House Alpha",
  "category": "housing",
  "author": "Example Artist",
  "license": "CC0-1.0",
  "sourceUrl": "https://example.com/original-asset",
  "file": "modern-house-alpha.glb",
  "units": "meters",
  "footprint": { "width": 8, "depth": 10 },
  "lods": [],
  "attribution": "Original mesh by Example Artist"
}
```

Do not submit marketplace content unless redistributing the actual source asset publicly is permitted. Avoid trademarked replicas, copied game models and assets whose provenance or license is uncertain. Use original work or licenses compatible with downstream redistribution and credit requirements (for example CC0 or CC BY, verified individually). Code and art may have distinct licenses; preserve notices and do not silently relicense work.

Future validation should enforce a bounded file-size/triangle budget, image dimensions, allowed MIME types, no traversal paths, no remote asset fetching and no arbitrary script execution. Each accepted manifest should have stable asset version, file hash, original creator attribution, reviewer and license metadata. See [CONTRIBUTING](../../CONTRIBUTING.md) and [the code of conduct](../../CODE_OF_CONDUCT.md).
