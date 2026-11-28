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

Both combined baseline jobs passed, inherited suite 31/32. Revised end-to-end assertions target exact v0.2.43 assets. Added tests/verify_recovered_runtime.py and tests/studio_browser_transfer.py; new CI results pending. No visual equivalence or hardware claims until actual tests pass.

Run 46089443024: full inherited suite 32/32 passed after correcting obsolete asset expectations; exact-byte gate passed. Browser job failed in dependency setup, not application code. Pinned browser runner to ubuntu-24.04; browser integration still unverified.

Pinned browser runner passed in both 46089530135 and 46089526070 (104 state templates / 48 functions, 330 embedded audit image hashes, raw/PNG equality, persistence, isolated bridge package). Added adversarial bridge tests and cache/classifier unit test; rerun pending. No physical hardware testing or general pixel-parity certification yet.

Bridge hardening CI passed twice. Added browser-to-adapter deployed-metric pixel equality probes across boost, hydrogen, quantum and G-force; native defaults only. Test results pending. No change to archived runtime.

Added warning phase adapter regression and actual browser border mask compositing audit; CI pending. Native metric commit ea121b5 baseline and inherited jobs passed, browser pending at checkpoint.

Both native parity and warning/border jobs passed. New shared numeric compositor custom parity and five independent historical frame SHA256 checks queued; do not certify until verified. Historical runner scope includes synthetic telemetry, not hardware.

46092116777 and 46092112762 passed all jobs including 53 pixel-identical numeric cases, five original frame hashes, 134 templates / 55 functions. New complete-family and >5 boundary tests pending. Baseline runtime untouched.
