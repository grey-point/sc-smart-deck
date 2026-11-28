# Decision log

| Date | Decision | Rationale/status |
|---|---|---|
| 2026-11-27 | Freeze features and production releases | Owner authorized recovery; avoid compounding drift |
| 2026-11-27 | Recover rather than rewrite | Substantial source, design data and history survive |
| 2026-11-27 | Reuse PR 19 working branch | Avoid another competing branch; main unchanged |
| 2026-11-27 | v2.1.9 Studio and v0.2.43 runtime are candidates, not certified combined baseline | Studio source present; runtime bytes missing |
| 2026-11-27 | Preserve legacy and migration branches | Unique changes and provenance must be inspected first |
| 2026-11-27 | No public Pages activation during recovery | Private repository assets could be publicly exposed |
| 2026-11-27 | GitHub carries project memory | New sessions read status, requirements and evidence before changes |

Superseded/rejected: artwork-first workflow as principal UI; Extra Thick option; re-created visual artwork in plugin packaging. Preserve historical source while auditing migration completeness.

| 2026-11-27 | Exact LIVE v0.2.43 import is recovered runtime baseline | All 233 files verified; no runtime edits |
| 2026-11-27 | Disable legacy generation hooks and automatic publishing | Protect recovered bytes; separate validation from release |

- Preserve latest main documentation changes as a two-parent recovery merge; do not promote main yet.
- Complete configured metric family exports eliminate stale severity fallback; explicit G-force and quantum defaults included. Original runtime remains immutable.
- Studio state override wins when present; remaining runtime/scoped artwork follows original behavior. Preserve routing, labels and static profile layout, defer further precedence changes pending explicit design scope.

- Owner approved promoting validated recovered development baseline to main. No production release, installation, or deletion. Use a single new branch for integrated generator.

- Integrated generator uses a standard-library local Python service (stable loopback port 8765) instead of duplicating builder code in JavaScript or publishing an external backend. Python prerequisite and origin migration documented. Existing standalone flow remains.

- Owner rejected local launcher user workflow. Replace it with browser-native packaging; share the exact runtime preparation function, retain independent Python reference for validation. Hosted delivery must not publicly expose private assets. Local prototype superseded in history.

- Owner chose downloadable single HTML over hosting; Netlify prohibited. Restore independent swatches with project-local persistence and migration of prior v1 border/interior palettes. Private Actions artifact only after validation.

- Owner's exact v2.2.0 backup is authoritative factory default source for v2.2.1. Do not normalize or reinterpret its artwork/threshold choices beyond existing Studio rendering rules; local changes still override defaults. Static profile/folder keys are Studio defaults/PNG exports, not runtime plugin actions.

- The later owner backup saved 2026-11-28T03:09:59.483Z supersedes the first v2.2.1 factory-default snapshot. Preserve exact bytes and previous revision in history; no further behavior changes for this update.

- Owner backup dated 2026-11-28T03:19:09.856Z supersedes previous approved snapshot. Use UTC timestamp in exported backup filenames to avoid ambiguity among browser downloads.

- Owner locked 360 exact designs; generated derivative Auto Pages profile now uses verified page/folder coordinate and original image digest mapping, not stale source action IDs. Rename display name only; preserve routing identifiers. No placement guessed for unassigned custom folders. Live identity/context strings remain runtime-owned.

- v2.2.2: give generated installers distinct monotonically increasing versions and provide explicit profile export. Do not guess folder placement, change routing identity, or overwrite installed profile data.

- Supersede prior 360-design snapshot with exact owner backup saved 2026-11-28T04:27:10.685Z; 373 designs. Preserve existing generator behavior and validate all 26 assigned profile images.

- Owner backup saved 2026-11-28T04:29:35.711Z supersedes the previous 373-design snapshot; unbreathable atmosphere interior yellow. Preserve exact bytes and earlier history.

- Supersede previous defaults with exact owner backup saved 2026-11-28T05:18:28.190Z. Preserve all artwork and rules as supplied; no inferred corrections.

- Lock the owner-approved 2026-11-28 pair: Button Studio 2.2.2 source at 71aae396 and generated installer 0.3.331.9865. Preserve exact backup and binary, register checksums and recovery location; no design changes.
