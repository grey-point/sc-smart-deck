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
| CI | Import run 46088781644 succeeded; both updated baseline CI jobs passed; inherited suite now 32/32 passed; exact-byte gate also passed; browser gate blocked by unsupported runner, pinned runner rerun pending |
| Pages | Previous configure-pages failure; deployment disabled during recovery |
| Browser designs | Local storage not accessible; backup if personalized edits exist before migration |
| Release | No production release or installation authorized |

## Next actions

1. Full inherited regression suite now passed. Inspect browser transfer CI after pinning supported ubuntu-24.04 runner; no runtime or renderer changes.
2. Review v2.1.10 border audit requirements and legacy branch unique changes; verify artwork and threshold behavior with actual browser and export tests.
3. Complete runtime/Studio contract, including known G-force and quantum-fuel differences, before implementing generator. Preserve baseline unchanged.
4. Validate hardware behavior and agree release gates; owner approval required for promotion or deletion.

The original installer, Studio source and Auto Pages export are recovered. No further uploads required for the runtime. Personal Studio backup optional if edits exist. Historical evidence remains in RECOVERY.md.

## Contract audit
See docs/Studio-Plugin-Contract-Audit.md for 11 source-derived findings. Exact-byte gate passed; browser/bridge gate rerun pending after runner fix. Runtime and Studio rendering source unchanged. No further uploads needed.

Legacy PR #12 reviewed against v2.1.9: gallery, custom text and striped backgrounds carried forward; editable palette management appears absent. Preserve legacy branch and log as regression candidate. Recovered border/atmosphere/folder requirements added to REQUIREMENTS.md.
