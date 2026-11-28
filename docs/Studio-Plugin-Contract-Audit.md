# Studio-to-plugin transfer audit (v2.1.9 / v0.2.43)

Source: button-studio/src/app.js (compiledPack, exportAll, exportPluginBridge, drawDesign, drawMetricNumber); bridge/apply_button_studio.py; bridge/studio-runtime.js; exact runtime at 0cf9119046123871e00898b849d5d64efa7961ef. This is a current-state audit, not a production contract or authorization to change designs.

## Existing contract

- Editable project: SC-BUTTON-STUDIO-PROJECT v2; browser key sc-smart-deck-v2-config. General artwork export: SC-SMART-DECK-BUTTON-STUDIO v2, sample PNGs for saved states or selected family. Not a runtime bundle.
- Actual plugin transfer: SC-BUTTON-STUDIO-PLUGIN-BRIDGE v1, targets package 0.2.43; bridge.json, glyph-atlas.json, 288px RGB/RGBA PNG templates and optional compressed RGBA sidecars. Selective saved states plus full edited rule/temperature families, atmosphere, unknown/unavailable controls, three transition states and complete quantum fuel family. Profile/custom keys excluded.
- Bridge patches the exact entrypoint hooks, produces manifest 0.2.43.5, adds studio-runtime.js and studio-render-data.json; input untouched. Runtime maps moving -> updating, orange -> warning, chooses last matching ordered threshold. This is a working candidate mechanism, not a final integrated generator.

## Discrepancies / release blockers

| ID | Finding from source | Required validation or decision |
|---|---|---|
| C01 | G-force catalog and original runtime critical at >=5; accepted requirement >5 | Correct only in a later approved derived build, assert exact boundary |
| C02 | Quantum fuel runtime has no custom bands; Studio export supplies full five-state family | Validate transfer-selected states at 75/50/25 and adjacent values |
| C03 | Bridge validates version and entrypoint strings, not input archive hash; duplicate function/state keys overwrite silently; raw sidecar only dimension-checks PNG, not pixel equivalence | Verify exact baseline identity, unique state IDs, canonical coverage, PNG integrity and raw equality |
| C04 | Export renders templates after waiting for symbol image only; original/deployed/layer/frame images may still load | Browser readiness and pixel checks; never ship black/partial art |
| C05 | Browser metric values use native digit masks scaled from 55px and nominal centering; bridge uses font rasterized glyphs for non-55px and ink-centered placement | Compare actual preview/exported runtime pixels across samples, negative values and nondefault sizes; do not declare equivalent from PNG dimensions |
| C06 | Adapter caches by PNG hash + formatted value; dynamic metadata, glyph size, position, color and function are not in key | Collision fixture with same shell but different number configuration |
| C07 | Adapter missing-state classification applies only when generating a derived package; original runtime semantics differ | Explicit known/moving/unknown/unavailable tests across fresh/stale/on-foot; no optimistic telemetry |
| C08 | Adapter returns a fixed custom warning image for MINOR FLASH/MAJOR FLASH before baseline timed renderer; custom power flash blank falls back to original asset | Verify actual timing and blank frames, define ownership |
| C09 | Adapter custom controls take precedence over existing per-key/ship artwork; context-switch renderer bypasses Studio; some context labels dynamic | Decide precedence explicitly, distinguish static/manual and telemetry-driven routes; no personal profile mutation |
| C10 | Artwork export README still mentions v0.2.8; actual bridge targets v0.2.43 | Correct user-facing labels during next authorized Studio revision; preserve historical source |
| C11 | No bridge release evidence for complete family coverage or exact renderer output on current source | Browser test actual transfer, compare raw/PNG bytes, package and unchanged original input; subsequent full-state pixel/threshold suite |

No runtime or Studio rendering changes made during this audit. Added CI gates to check exact recovered file bytes, built HTML profile-image hashes, disposable-project save/reload, actual transfer and bridge output. Tests in progress; any failures remain visible. Full visual/hardware validation remains separate.

## Legacy regression / recovered requirements
C12: v1.2.1 provided editable independent swatch palettes; current Studio fixed PALETTE with custom hex but no add/remove. Preserve as candidate requirement. C13: current visible labels still include historical revision suffix for Auto Pages profile. Fix labels only after approved revision; preserve IDs/raw filenames. C14: actual catalog defaults for G-force critical use gte 5, so the future transfer must explicitly correct both catalog and derived runtime. User approved no mandatory separate user review stage; automated validation remains necessary.

## Recovery corrections and evidence
- C11 basic browser/bridge gate passed in both 46089530135 and 46089526070: 330 audit hashes, 104 templates/48 functions, PNG/raw equality and isolated package. Full-state pixel parity, especially dynamic values, remains open.
- C03 exact file digest, duplicate archive/function/state rejection and PNG/raw equality checks implemented in recovery branch bridge. Added negative-input tests; CI pending. Canonical catalog and coverage validation still open.
- C06 adapter cache includes dynamic metadata and unit now. Synthetic same-shell/different-number-format regression and C07 classification tests added, CI pending. This does not change the recovered base runtime.

## Native transfer fix (candidate)
C03/C06/C07 tests passed in 46089796711 and 46089791239. C04: per-design assets decoded before transfer; C05: deployed 55px template-only rendering must use requested severity blank shell, not missing-data shell. Adapter uses the Studio native integer glyph compositor for this path, including actual rounding/precision and width limits. Explicit empty rule arrays mean no bands. New actual browser vs derived-runtime pixel comparisons are required; not yet passed. Editable/non-native glyph parity and warning animation still unresolved. No intentional visual changes.

C08 candidate: preserve original annunciator phase timing by passing actual warningFrame result and using identical timestamp for baseline fallback. Blank phases never overridden. Power blank phases unchanged. Unit tests pending; full mocked telemetry timing test for derived runtime still outstanding. Border mask audit checks compositing/black gap and reports shared pixels; source history and geometry comparison remain separate.

C05 native 26 comparisons passed both runs; C08 adapter warning phase and border compositing passed both subsequent runs. Candidate editable numeric correction: one shared deterministic native-mask compositor embedded in both outputs; original glyph, position, size and color preserved, changed raster interpolation for edited values only. No second renderer and no independent glyph redraw. Added historical v2.1.8 border SHA checks and 27 edited numeric preview comparisons; pending CI. Source frame art untouched. Remaining: full contract/defaults/precedence validation and owner approval.

## Confirmed recovery evidence
Both 46092116777 and 46092112762 passed 53 exact pixel comparisons including 27 edited numeric cases, 134 template transfers across 55 functions and five source frame SHA256 matches. C04/C05/C06/C08/C11 validated at covered scope; C01/C14 candidate correction and C02 complete family export in latest consolidation commit, CI pending. C09 policy explicitly documented in docs/Studio-Plugin-Contract.md; context/routing and profile static assets remain runtime/manual paths. C12 deferred UX recovery. C13 user-facing profile labels corrected, identifiers unchanged. No hardware claims.
