# Product requirements — recovered, provisional register

This is a recovery snapshot, not an authorization to implement. Preserve the existing v2.1.9 candidate while missing details are recovered. Evidence: prior project conversations, Studio README and migration branch documentation; no claim of full historical coverage.

- Function-first Button Library is the principal workspace: categorized API functions, per-function/per-state persistent designs, numeric threshold bands, live preview and persistent right-side inspector beneath preview. Remove separate recipes workspace only after preserving/migrating recipes and source identities.
- Preserve exact original Star Citizen artwork, embedded UAV typeface, fixed text size and placement, 288 x 288 PNG output, gallery access, custom hex/swatches and existing design data. Unedited source states must remain exact; no approximation.
- Thin: existing rounded outline unchanged; standard controls/status. Thick: existing caution-striped visual unchanged; warnings/critical/unavailable. Remove Extra Thick. Hollow Thick: exact Thin outer outline plus original Thick inner square outline, completely black space between, no caution stripes; independent exterior and interior border colors, independently of symbol/text colors; existing default and custom hex swatches. Navigation/folders use Hollow Thick convention. Folder dimensional treatment exists in v2.1.9; later geometry decisions require recovery before change.
- UNKNOWN uses thick yellow; UNAVAILABLE uses thick dark gray. Never infer status from command issuance. Transitional text UPDATING, not MOVING.
- Recovered user notes: correct decoupled ON/OFF polarity; exterior lights ON thick green; closed doors thick red. Add orange thick severity for health, food, drugs, O2, H2O, temperature and REM. ALT yellow at 2500, red at 1000 (boundary test required); boost yellow <=50, red <=25; G-force yellow >3.5, red >5; density and heading normal/unknown only. H2 fuel yellow <=75, orange <=50; remaining thresholds incomplete, recover rather than guess.
- Studio owns artwork and configured thresholds; plugin owns telemetry, state selection, hotkeys, page routing and device integration. No extra aesthetic renderer. Integrate export/generation once actual runtime baseline and export contract are verified.
- Do not alter the personalized Auto Pages profile or install anything on the user's device as part of recovery. Preserve local designs using backup/import.

- Recovered v2.1.8 archive and v2.1.9 catalog confirm both fuel families use caution <=75, warning <=50, critical <=25. G-force approved >5 remains different from catalog >=5; track as correction, not baseline change.

## Recovered conversation decisions
- Hollow Thick black gap, exact Thin exterior/Thick inner-square; no stripes; independent border colors and text/graphic color. Preserve existing Thin and Thick geometry. Historical shared-edge inner rails were derived, not original supplied artwork. Audit type and color as well as geometry; no design changes during audit.
- Atmosphere: ATMO / SAFE, ATMO / DNGR, ATMO / DATA. Metric no-data uses proper shell with dark-gray striped thick border and DATA. Folder rear color masked outside white outline; new folders have no default symbol. Auto Pages filter must include effective landing gear assignments.
- Studio is visual authority, final integrated Generate Plugin workflow consumes Studio assets/config without reinterpreting designs; no separate mandatory user visual-review stage. Automated fidelity tests are engineering gates, not an additional user step.
- User previously requested adding/removing default swatches. v1.2.1 implemented independent editable border/interior palettes; v2.1.9 source has fixed PALETTE and custom hex, no palette add/remove UI. Recover this requirement as a potential regression, not permission to implement during freeze.

## Consolidation update
The explicit G-force >5 boundary is now reflected in candidate Studio defaults and complete family transfer; original runtime provenance retained. Quantum family is always transferred. Existing profile identifiers remain stable while visible labels say Auto Pages. See docs/Studio-Plugin-Contract.md for current explicit ownership and remaining limitations.

## First-test candidate
Editable swatch management restored per field: add current custom hex, remove saved swatch without altering selected design, reset palette independently; persist via project backup/import. Historical profile identity keys preserved. Browser-only Generate plugin verified; distribute downloadable HTML without hosting.

## Profile synchronization
All 360 owner-approved designs remain exact factory presets. Existing conventional profile artwork must flow into newly generated Auto Pages profiles without altering key assignments, hotkeys, page routes or original recovery archive. Display name must omit R5. Unassigned custom folder designs are not placed without explicit direction. Dynamic routing states must use Studio when configured; live ship/context labels retain telemetry.
