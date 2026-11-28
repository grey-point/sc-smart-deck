# Change log

## 2026-11-27 — recovery checkpoint (not a release)
- Inventory GitHub branches, PRs, source tree, version mismatch, CI and publication status.
- Confirm v0.2.43 migration tooling exists but source import has not happened.
- PR 19 regression gates passed; add durable recovery documentation and issue 20.
- No production changes or deletions.

## Existing historical releases
- Button Studio v2.1.9: last released version recorded by button-studio/README.md; exact download comparison pending.
- LIVE v0.2.43: intended installed baseline identified in Studio deployment data and migration docs; exact installer pending recovery.
- GitHub plugin main v0.2.8: historical baseline; details in legacy README and merged PRs.

## Verified runtime import
- Imported exact LIVE v0.2.43 runtime and preserved original ZIP; Node 24 validation and repeatability passed. Align root version and nonmutating build commands, retain legacy instructions, freeze publishing. Not a release.
