# Current project status — 2026-11-27

**Recovery freeze.** [Issue #20](https://github.com/grey-point/sc-smart-deck/issues/20) is the task ledger; [draft PR #19](https://github.com/grey-point/sc-smart-deck/pull/19) is the recovery workspace.

| Component | State |
|---|---|
| Main | fa51d42b1ccdd62f2bdf6253b77cac235c522857; unchanged, historical plugin v0.2.8 |
| Studio | v2.1.9 source; offline build passes; exact release comparison and visual audit pending |
| LIVE runtime | v0.2.43.0, original 233 files imported at 0cf9119046123871e00898b849d5d64efa7961ef; checksum, byte comparison, Node 24 smoke tests and repeatable packaging passed |
| Original installer | recovery/SC-Smart-Deck-v0.2.43-LIVE.zip preserved in GitHub; hash verified |
| Auto Pages profile | Owner export verified: 22 pages/folders, 224 actions, 57 plugin keys, 167 PNGs all present in Studio audit registry. Raw owner export retained outside GitHub |
| Catalog | Identical 83 runtime and Studio function IDs |
| CI | Import run 46088781644 succeeded; both updated baseline CI jobs passed; inherited suite now 32/32 passed; exact-byte gate also passed; both pinned-runner CI runs passed, including browser and real bridge export |
| Pages | Previous configure-pages failure; deployment disabled during recovery |
| Browser designs | Local storage not accessible; backup if personalized edits exist before migration |
| Release | No production release or installation authorized |


## Current checkpoint
- Both 46090337871 and 46090341948 passed 26 native numeric preview/runtime pixel comparisons (117 templates, 51 functions). Both 46090447388 and 46090442513 passed warning phase and border compositing tests (6,116 outer pixels, 3,376 inner, 12,609 black gap; zero overlaps, zero outside Thick, zero unexpected).
- Current change adds single shared numeric compositor for edited/custom-size metrics, scaling original native alpha masks with deterministic bilinear interpolation; intentionally replaces browser-dependent antialiasing only for edited/non-native metrics. Native deployed rendering unchanged. New 27 custom preview comparisons and five historical source hash checks pending CI.
- Next: inspect latest CI, address remaining accepted threshold and visual-default discrepancies/precedence, finalize generator contract and consolidation approval. No original runtime bytes, frame sources or personal profile changed. No deployment.
