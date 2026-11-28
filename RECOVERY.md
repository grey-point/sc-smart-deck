# Recovery evidence register — 2026-11-27

## Branch inventory
| Ref | Head | Relative to main | Disposition |
|---|---|---|---|
| main | fa51d42b1ccdd62f2bdf6253b77cac235c522857 | baseline | Preserve; mixed generations |
| audit/button-studio-v2-1-9-regressions | 378202ea2b0ea7d2c1a82b412c5a1e3a61234677 | +1/-0 at audit | Existing working branch; PR 19 |
| migration/v0.2.43-authoritative | 66d689ca367dbe68c40591443363220902427d36 | +2/-3 | Preserve; importer/packager only, no v0.2.43 source import |
| feat/icon-studio-v1-2-1 | ccb55e24002daf327b3f253c752ced78e0140bd2 | +2/-8 | Preserve; legacy PR 12, compare useful unique fixes before retiring |

GitHub API returned four branches, all reported unprotected, 16 PR records (two open), zero releases, zero tag refs. Historical merged PRs record Icon Studio v1/v1.1 (#7/#8), plugin progression v0.2.1–v0.2.8, and Button Studio publishing source (#18). Main recursive tree was not truncated. No history removed.

## Asset inventory / authority matrix

| Asset | Evidence | Authority status |
|---|---|---|
| Studio source | button-studio/src + README on main | v2.1.9 recovery candidate |
| Catalog | button-studio/src/catalog.json blob a968c15f761ce48648ab775b80384028829c952b | 83-function catalog reported by prior audit; runtime parity pending |
| Artwork manifest | button-studio/src/artwork-manifest.json blob 1fe7dbc6e28a9840fa8563374f8bb9f099fb12e9; data-parts chunks | 823 identities reported by prior audit; completeness and source-exact comparison pending |
| Auto Pages reconciliation | button-studio/src/r5-reconciliation.json blob 4294cc00406294bdde0736f64570cfbc749a920c | 60 repairs, 71 intentionally preserved entries |
| Auto Pages deployment | button-studio/src/deployment.json blob 6807841a4eb35599f7dd7ed3b7437a9e01abb6b9 | References plugin 0.2.43; not actual profile bytes |
| Runtime | main package.json 0.2.8; plugin manifest 0.2.8.0 | Historical only; not v0.2.43 |
| Migration logic | migration branch tools/import_live_baseline.py, tools/package_live.py, tests/live-baseline-smoke.mjs, docs/studio-plugin-migration.md and CI changes | Candidate recovery tooling; not yet executed |
| Plugin transfer bridge | button-studio/bridge (Python, PowerShell, cmd, JS) | Preserve until final generator contract validated |
| Legacy Studio | tools/icon-builder; docs/icon-recipe-schema.md; docs/icon-studio-v1.1-spec.md; PR 12 | Historical, audit for unique assets/features; do not merge blindly |
| User projects | browser key sc-smart-deck-v2-config | Not in repository; preserve/export before moving origins |
| Historical downloads | prior conversation records exact v0.2.43 ZIP filename; Library search found Studio v2.1.7 HTML only | Original latest ZIP and backup not accessible in current session |

Importer records expected **outer installer SHA-256** `64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c`, inner manifest 0.2.43.0, 233 files. These are requirements of the existing importer, not independently reverified bytes. A prior Studio v2.1.7 Library snippet references a different hash prefix (55b15635b4e4fb18); hash target/layer unknown. Investigate, do not treat as proof of corruption.

## CI / deployment
- Main run 45878859858 succeeded for historical plugin.
- PR 19 runs 46039725951 and 46039747850 succeeded, including new regression tests.
- Pages run 45878859773: checkout, build and upload success; configure-pages failure; Deploy skipped. No live publication proven. Do not enable until owner accepts possible public exposure.
- CI currently packages on every push/PR and derives version from root package.json; this is not a release approval. No GitHub release published.

## Unresolved
1. Exact original v0.2.43 installer, profile and latest Studio user project backup; original full artwork archive versus Studio curated set.
2. Determine runtime semantics and state coverage from actual source; compare threshold inclusivity, stale/no-data aliases, mappings and artwork hashes.
3. Recover all accepted v2.1.10 border geometry decisions; current renderer has not been visually validated.
4. Review older PR's seven changed files for unique useful assets/behavior; keep history until approval.
5. Build final canonical artifact contract, test reproducibility, hardware and profile behavior, release gates.

## Recovered owner-supplied Studio v2.1.8 ZIP (2026-11-27)
- Filename: SC-Smart-Deck-Button-Studio-v2.1.8(1).zip; 25,284,811 bytes; SHA-256 `81e3648f4c4eca3eacda7e6725578b7e7cba2ea6cf618c9e6ecf843ea5ea8b4e`. ZIP CRC integrity passed; 370 entries.
- Independently verified all 330 audit PNG SHA-256 hashes match the full registry exactly. Catalog (83), artwork manifest (823), and Auto Pages reconciliation file have byte-identical Git blob IDs to main. Source and standalone HTML included; separate font file omitted, embedded in HTML. Do not distribute font.
- Audit report identifies original Auto Pages and plugin 0.2.43, 224 actions/22 pages, 57 plugin keys/41 functions, 167 saved PNGs, 322 runtime source paths, 99 metric shells. These are historical audit results; no rerun of browser or hardware tests here.
- Threshold audit JSON records 1672 comparisons, zero mismatches; text-layer sweep records 50 states, zero outside-text changes. README records fixed 34px text, separate 55px numeric glyphs, both fuel families normal/caution <=75/warning <=50/critical <=25/no data, one-time migration, and tested bridge output 0.2.43.5. Four power-life/gravity source states excluded from automatic text decomposition. Preserve originals.
- ZIP contains neither original installer/profile nor personalized Studio project backup. It is a historical Studio distribution, not those inputs. Owner should retain original ZIP; raw archive not uploaded to GitHub in this session. v2.1.9 remains candidate baseline; no rollback.

## Owner-supplied Auto Pages profile (2026-11-27)
Original export received; SHA-256 `d032aceb8d802e6eefd313c456bc08b16f9bdc111d3a476779486a53023f9357`, 1,631,832 bytes, 239 ZIP entries, CRC integrity passed. Independently counted 22 page/folder manifests, 224 actions, 57 Smart Deck actions, 119 hotkeys, 22 page navigation actions, 13 parent and 13 child folder actions, 167 PNG files; all relative state-image references resolve. 40 explicit function/system identifiers plus two defaulted keys, consistent with earlier 41-function inventory including default. Plugin action metadata includes historical versions through 0.2.43.0; it does not establish installed runtime bytes. Raw profile preserved as supplied by owner, not committed or modified; contains device and local configuration metadata. Compare full image hashes and action mappings with Studio audit before certifying exact equivalence.

## Verified LIVE v0.2.43 installer received (2026-11-27)
- Owner upload SC-Smart-Deck-v0.2.43-LIVE(1).zip, 3,489,715 bytes. Outer SHA-256 64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c exactly matches expected. Inner installer SHA-256 82b7308ac252652e833c3a17258b8afba2995ba8da8a3b93693593070fa41759. Both CRC tests passed. Safely extracted 233 files, including 206 PNGs, 14 bin files, 6 bundled profiles, 4 UI files, native helper, package.json and manifest. Manifest 0.2.43.0. All JS syntax checked with local Node 22.16.0; target Node 24 and hardware not tested.
- Runtime catalog and Studio v2.1.8 have identical sets of 83 function IDs. All 167 Auto Pages profile PNG files match hashes in Studio audit registry (95 unique hashes). 171 of 206 runtime PNG files appear in registry; remaining 35 require purpose/path review, not presumed missing or corrupt.
- Reproduced G-force at 3.5 normal, >3.5 caution, exactly 5 critical (approved intent strictly >5). Original quantum fuel is listed in noCustomStates and always normal for finite values, despite later Studio requirement for matching fuel thresholds. Preserve exact recovered runtime, track these as future corrections rather than modifying baseline.
- Exact archive is currently in conversation workspace, not in GitHub. GitHub connector has no direct binary file transfer from local workspace. Import tooling is copied from migration branch into recovery branch to avoid conflicting implementations. Root package metadata and old CI remain historical until source import and CI reconciliation. Do not package legacy runtime as recovered release.

## GitHub runtime import completed
- Original archive committed at 01833622e90c22a88075c88069adb55f5c394b93; retained under recovery/SC-Smart-Deck-v0.2.43-LIVE.zip. Git blob 4a13bb35b0e348b113b6d0af85ae46205c6400ea.
- Import workflow run 46088781644 completed successfully: exact archive checksum, 233 byte-identical extracted files, Node 24 smoke checks, two byte-identical deterministic packaging runs; runtime commit 0cf9119046123871e00898b849d5d64efa7961ef. Independent Git-tree vs local extracted file fingerprint matched (FNV-1a over sorted relative paths and Git blob hashes: 3bceb145afd81767).
- This supersedes the earlier missing-installer and pending-import entries above. Root metadata now aligned with 0.2.43; legacy README preserved; old profile/catalog generation removed from active package scripts to avoid mutating imported baseline. CI validates recovered source on every branch; historical suite runs separately to expose compatibility gaps. Pages changed to manual-only with an explicit recovery block; no publication. All changes on PR 19 only.

## Combined CI and transfer audit
Both baseline jobs (46088884823, 46088889345) succeeded. Inherited tests: 31/32 passed; plugin.test.mjs:78 timeout expecting legacy gear-down.png rather than profile-default-gear-on.png. Updated inherited assertions for actual v0.2.43 gear, coupling, master mode, health and atmosphere output; retain mock WebSocket/telemetry, hotkey, routing and silent confirmation assertions. Revised suite not yet verified. New exact-byte gate compares all 233 files against archived installer; new browser transfer integration gate; contract findings in docs/Studio-Plugin-Contract-Audit.md. No runtime or renderer modifications.

## Test completion and legacy Studio review
- Run 46089443024 historical-regression-audit job 140806659977: 32 tests passed, 0 failed, 0 skipped. Recovered runtime unchanged. Baseline job 140806659593 passed all substantive steps including 233-file byte integrity, version/catalog agreement, smoke/Studio tests and repeatable packaging.
- Browser job 140806659948 failed before execution: Playwright 1.51 lacks ubuntu-26.04 support (ubuntu-latest runner). Pin ubuntu-24.04; no claim of browser test success yet.
- Reviewed PR #12 v1.2.1 README and test source against v2.1.9. Custom text, 823 artwork gallery, stripes and independent color controls are carried forward. v1.2.1 add/remove/reset swatch UX absent in v2.1.9 fixed PALETTE implementation. Original v1.2.1 used a temporary renamed font fixture in testing, not the real embedded font; do not treat its visual test as authoritative. Preserve branch; do not blindly merge. v2.1.9/v2.1.10 prior conversation reports 92 editable states, 42 plugin static states and 141 conventional buttons unconverted; border audit 247 plugin state images, 238 Thin/Thick matches and 9 intentional flash blanks. Historical reported evidence only; not revalidated yet.

## Browser validation and bridge hardening
- Both 46089530135 and 46089526070 completed successfully. Browser job 140806938587 built the offline HTML, verified 330 embedded audit image hashes, exercised independent Hollow Thick colors and save/reload, exported 104 unique states across 48 functions, compared PNG/raw buffers and built isolated v0.2.43.5 package without modifying original or bundled profiles.
- Recovery-only bridge hardening: canonical file digest computed locally from owner installer (233 files, sorted UTF-8 filename + NUL + raw SHA-256 digest for each): 0abc10d0aa0d7d6a83d92cdee68932eac5501ff8fefbf5684b6985ac11d96589. Allows exact-byte repackages but rejects changed runtime even with same version. Duplicate transfer IDs and PNG/raw discrepancies rejected. Adapter cache now includes numeric metadata and display unit; test isolates collision using synthetic glyphs. These are derived-package tools only, original plugin unchanged. Adversarial and regression tests added; results pending.

## Native metric transfer recovery
Both 46089796711 and 46089791239 passed bridge adversarial, cache/classifier, baseline and browser tests. Source audit confirmed native deployed templates rendered with null samples selected the missing-data shell. Fixed export-only blank native template selection; use exact native compositor/precision/width in adapter, preload design-dependent images and respect explicit empty threshold families. Original runtime remains byte-identical and preview rendering path unchanged. Browser compares actual deployed metric previews with adapter PNGs for representative threshold boundaries; pending CI. Editable non-native sizing, warning flashes and border fidelity remain open.

## Warning phase / border audit candidate
Native metric commit ea121b5 baseline and inherited jobs passed; browser job still executing at check. Bridge now passes original warningFrame phase into adapter and same timestamp into fallback renderer; custom flash images only appear on illuminated phase. Original power flash behavior retained (blank frame falls back to baseline). Added phase fixture and browser mask audit (Thin/Thick exact embedded masks, Hollow Thick color independence, black gap, overlap and inner-vs-Thick measurements). These tests establish composition, not independent historical source authenticity. CI pending; no visual design change.

## Custom numeric / historical border validation candidate
Native 26 comparisons passed both 46090337871 and 46090341948; warning/border tests passed both 46090447388 and 46090442513. Historical v2.1.8 original owner ZIP (SHA256 81e3648f4c4eca3eacda7e6725578b7e7cba2ea6cf618c9e6ecf843ea5ea8b4e) reopened locally, src/assets.json frames extracted and SHA256 pinned in browser tests. Shared numeric-compositor.js now embedded in Studio build and derived bridge adapter. Uses original native glyph masks, same nominal advance, size, y and tint; deterministic bilinear scaling rather than prior browser-dependent interpolation (minor antialias changes to edited previews possible). Native deployed 55px path untouched. Export preserves title text including original token filtering, and dynamic editable values no longer depend on title token. Test 27 custom examples including 24/37/55/70px, color, negative/decimal/temp/missing, alongside 26 native probes; CI pending. No production changes.

## Consolidation checkpoint
Both 46092116777 and 46092112762 passed every job: 53 native/custom numeric preview-runtime pixel comparisons, 134 templates / 55 functions, five exact historical border hashes. Main advanced independently to 5ca89d40b44e3ddb3c5c6e09c552b901844121ac (README, CHANGELOG, telemetry notes only); incorporated this documentation history in recovery via two-parent merge commit. Original main README retained as docs/history/README-main-cleanup.md and historical changelog retained, no main changes. Corrected explicit approved G-force >5 boundary in Studio catalog and ensured complete metric family export, including G-force and quantum defaults. Preserve archived baseline's actual >=5 behavior. Visible Auto Pages terminology corrected without changing IDs or storage. New CI pending. Scope/precedence documented; no production promotion.

## Owner-approved promotion
Owner authorized proceeding after final validation. Runs 46092532872 and 46092528916 both passed on 098388353986065202f650cef2c571dc9a0416b2. Main was advanced without force to that exact validated commit, preserving the recovery and other historical branch refs (rather than triggering automatic head-branch deletion). This is development source promotion, not deployment. Future integrated generation work starts from this baseline.
