# Architecture and ownership

Target: one authoritative repository; Studio is the design/configuration authority; plugin is the runtime authority. Build tooling validates and packages. Current architecture is transitional, not a recovered release.

Studio source: button-studio/src/ (HTML template, JS, CSS, font, catalog, artwork, compressed data parts, build.py). Build: python button-studio/src/build.py -> button-studio/release/index.html. Browser drafts use sc-smart-deck-v2-config. The Python/PowerShell bridge is an existing transfer mechanism, not the final integrated generator.

Runtime: com.jbj.sc-smart-deck.sdPlugin/; current main is legacy 0.2.8. Candidate target 0.2.43 must come from verified installer bytes. Migration branch imports and packages them; not merged. Runtime telemetry is read-only, input is configured hotkeys with conservative state handling.

Contract to finalize: canonical function/state IDs, exact PNGs, dynamic metric layers and glyphs, thresholds (precedence/inclusivity), unknown/unavailable/stale states, flash/transition aliases, dimensions, hashes, unit and rounding rules, coverage manifest. No fallback artwork substitution to conceal missing designs. Validate actual complete exports before building production adapter.

Release flow: source + assets + versioned configuration -> validation -> offline Studio and installable plugin -> owner approval -> publication. Release Studio and runtime versions independently; document compatibility pairing.

## Current recovered runtime
The recovery branch contains the exact v0.2.43 runtime at 0cf9119046123871e00898b849d5d64efa7961ef. Root scripts now build from existing source without regenerating catalogs or profiles. Main is still historical. See PROJECT_STATUS.md for current state.

See docs/Studio-Plugin-Contract-Audit.md for actual current bridge semantics and unresolved contract issues. Integrated generation is still blocked pending validation.
