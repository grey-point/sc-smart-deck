# Test and release gates

Passed: main historical plugin CI and two PR 19 CI runs (see RECOVERY.md). Studio regression tests cover structural catalog, inspector, border choices, independent color controls and self-contained Python build; these are not pixel-level browser or hardware tests.

Required before recovery approval:
1. Verify installer SHA-256, archive contents, manifest, file hashes and safe extraction; retain original input.
2. Verify Studio source-to-release build, asset counts and exact PNGs, native glyphs and unchanged renders; test edited preview/export and browser persistence.
3. Compare actual 0.2.43 runtime functions/states to Studio IDs and Auto Pages key assignments; test unknown/unavailable, stale data, toggles, flash and updating aliases, boundaries and metric rounding.
4. Check complete transfer export, independent border colors, static and dynamic artwork, archive references, schema, syntax, reproducibility and Stream Deck validation.
5. Verify Windows/physical Stream Deck and LIVE game behavior on disposable profile before claiming hardware compatibility. Owner approval required for installation and production promotion.
6. Record source commit, Studio version, plugin version, SHA-256 and test outcome for every release. CI artifact is not a production release.

Import workflow 46088781644 passed on Node 24: 233 byte-identical files, runtime smoke tests and deterministic packaging. New CI independently gates version alignment, catalog parity, Studio tests and runtime packaging; inherited regression suite runs as a separate audit job (not silently ignored). Full legacy suite result pending. Hardware and visual tests remain outstanding.
