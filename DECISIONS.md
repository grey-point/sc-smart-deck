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
