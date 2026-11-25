# Plugin migration and Studio handoff

This branch preserves main until the v0.2.43 installer source has been imported and verified. The last known GitHub main is v0.2.8; do not rebuild the newer plugin from it.

## Baseline

Import the actual SC-Smart-Deck-v0.2.43-LIVE.zip (SHA-256 64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c). Run:

    python tools/import_live_baseline.py /path/to/SC-Smart-Deck-v0.2.43-LIVE.zip --replace
    python tools/package_live.py

Requires Python 3 and Node 24. The import is limited to the plugin directory. The packager copies every input byte, validates referenced files and JS syntax, checks profile ZIP integrity, and writes deterministic versioned installers and SHA-256. No PDF or artwork generation. Do not merge until source import, regression tests and CI are complete.

## Ownership

Button Studio owns exact visual output, state artwork, metric composition and configurable thresholds. Plugin owns LIVE telemetry, state selection, keybindings, page routing, warning timing and device integration. Build tooling validates, packages and releases. No second aesthetic rendering system or required visual-review stage.

The inspected Studio v2.0 export uses format SC-SMART-DECK-BUTTON-STUDIO version 2, with functions (id, kind, runtime, metric, warning, states, thresholds), and artwork references. Its exportAll presently writes PNGs only for modified states; the manifest includes the entire catalog. It identifies the v0.2.8 catalog. This is not yet a complete production package. Await the Studio chat's final export contract and a real sample before implementing the production adapter; do not silently approximate missing designs.

The final adapter must validate control/state coverage, identity, dimensions, file paths, hashes, threshold precedence and inclusivity, missing/stale data, numeric display units and rounding, and flash/transition aliases. Use studio-rendered static assets and studio-specified dynamic layers/glyphs; do not substitute a font. Keep current runtime as baseline until integration passes. Existing v0.2.43 G-force severity treats exactly 5 as critical; requirement was strictly greater than 5. Fix through validated Studio threshold rules, not an undocumented visual change.

No user profile or LIVE installation modifications are performed by this migration.
