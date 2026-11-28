# Current project status — 2026-11-27

**Recovery freeze.** [Issue #20](https://github.com/grey-point/sc-smart-deck/issues/20) is the durable task ledger. [PR #19](https://github.com/grey-point/sc-smart-deck/pull/19) is the sole working branch for the recovery documentation and Studio regression gates.

| Component | State |
|---|---|
| Main | fa51d42b1ccdd62f2bdf6253b77cac235c522857; Studio v2.1.9 source, plugin v0.2.8 |
| Studio v2.1.9 | Candidate baseline identified by repository README; offline build passed; exact released HTML comparison pending |
| LIVE v0.2.43 | Exact owner installer recovered and hash verified; GitHub import pending |
| Auto Pages | Studio deployment data identifies 22 pages, 224 actions, 57 plugin keys, 41 unique functions; owner export received and ZIP integrity verified; exact Studio reconciliation pending |
| Regression gates | Commit 378202ea2b0ea7d2c1a82b412c5a1e3a61234677; CI runs 46039725951 and 46039747850 succeeded |
| Pages | Offline build and artifact upload succeeded; configure-pages failed; deploy skipped |
| Tags/releases | No tag refs or published releases found |
| Browser designs | Local storage not accessible here; owner backup required before migration |

## Next action

Import verified owner installer into recovery branch, using existing migration importer and preserving exact original ZIP. If hash differs, preserve both and investigate archive layers; never disable integrity checks merely to pass. Before applying migration, diff the importer/packager against current Studio source and prevent packaging v0.2.8 as the recovered release. Recover exact Studio backup and v2.1.10 audit instructions, then perform runtime and artwork reconciliation.

Do not start integrated plugin generation or renderer changes until source recovery. No branch deletions or production promotion.

## Owner archive received
Studio v2.1.8 ZIP integrity and 330 image hashes independently verified; three core data files match main byte-for-byte. See RECOVERY.md. Original v0.2.43 installer is recovered; GitHub source import and optional personal Studio backup remain outstanding. Auto Pages profile export received and validated; see RECOVERY.md. No rollback.

Use the term Auto Pages profile, not its historical revision suffix.

## Verified installer checkpoint
All 233 files recovered in workspace, archive SHA-256 matches expected. Studio/runtime 83 IDs match exactly; all 167 Auto Pages profile PNGs match historical audit registry. Reproduced G-force and quantum fuel threshold differences. Existing migration tools copied to recovery workspace. No source commit yet; no production deployment.
