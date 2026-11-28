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

## Recovery validation
- Shared compositor, historical frame hashes, native and edited numeric tests passed at f1c5570 (53 comparisons). Candidate G-force boundary and complete family transfer, profile naming and documentation consolidation; CI pending.

---

# SC Smart Deck runtime changelog

Historical release notes retained from the original README, in their original order. These describe the stated version at the time, not a new compatibility certification.

## LIVE v0.2.1 control fixes

- Master-mode (`B`) keyboard fallback now holds the key for 550 ms rather than a 60 ms tap, matching the LIVE long-press binding.  Other controls retain 60 ms.  Windows actual game validation is still required.
- The unused STEALTH enum is not presented as a selectable master mode; only SCM and NAV are recognized.
- Wing transformation (`\'`) continues to send the original profile hotkey, but the indicator remains UNKNOWN/UNAVAILABLE if the LIVE telemetry stream lacks the `transformation` field.  No optimistic state switching.
- The original/default image mappings are **unchanged**, pending explicit review of the existing icon archive and the owner’s preferences.

## LIVE v0.2.2

- Confirmed telemetry-driven controls update silently; no `showOk` overlay. Actual keyboard failures still show an alert.
- Coupling reads the active boolean of a present `ifcs_coupled` message, even when enabled is false (LIVE hypothesis based on hardware testing). A missing message remains unavailable. No press-based state inference.
- Diagnostics include all 24 interpreted states, selected control and image override status, bounded numeric wire layout, and the last 16 distinct SCM/NAV, wing and coupling observations. No player identity, position, or raw bytes are included.
- SCM/NAV and wings retain their schema-defined enums. Hardware validation and raw LIVE observations remain required before changing these mappings.
- Moving artwork takes precedence over custom UNKNOWN artwork so transition indication is preserved.

## LIVE v0.2.3

- Correct the bundled CPLD icon polarity: highlighted when actually coupled, unhighlighted when decoupled. The v0.2.2 decoder is unchanged. Custom ON/OFF images continue to correspond to internal decoupled/coupled states respectively.
- Hardware diagnostic on 4.10.3 LIVE, Aurora: both coupling states confirmed (present empty submessage versus active=1/enabled=1). Master-mode field 12 and transformation field 4 are absent in the sampled vehicle/flight-state messages; the history records no change in either expected field. Doors message also absent in the final snapshot. Do not infer state from hotkeys or shield/weapon power. Keep these controls keyboard-capable and neutral until independently supported.

## LIVE v0.2.4

- Unsupported SCM/NAV, transformation, door and port controls retain hotkeys and explicit NO DATA static artwork. Custom static icons can be set independently. Actual telemetry automatically takes precedence when present.
- 15 new catalog entries: 13 IFCS/settings indicators and two display-only context/ship keys. Unassigned hotkeys are intentionally blank. Active flag is read only from present IFCS messages, even when enabled=false; hardware validation required.
- Current context and ship/class are shown in every inspector; current ship artwork overrides are per key and class. Crew role is CREW, not confirmed passenger. No automatic switching into the original profile (SDK restriction).
- Explorer decodes named fields from vehicle/actor/weapons/turret/events/force feedback; excludes balance and other personal fields. LIVE reference distinguishes 5.0-only fields. Optional read-only on-disk LIVE executable inspection validates descriptors and runtime mapping; a mismatch uses the reference and reports an error rather than guessing. The scanner is opt-in and not tested against a real Windows game executable. No game process access or game-control RPC.
- Temporary neutral SVG artwork for new functions; existing validated artwork unchanged. Physical tests required.

## LIVE v0.2.5

- 750 ms stable context, immediate unknown on stale actor. Disposable 5-page profiles for standard, Mini, XL, Plus and Neo; press Auto context test profile to opt in. On a test page press AUTO CONTEXT to pause/resume; leave via normal profile selector. Only visible test controllers can initiate automatic navigation. Profiles are generated at build; actual import and navigation require physical testing. No original profile mutation.
- Numeric telemetry display with selectable fuel, boost, speed, altitude, actor vitals and countermeasure counts. Threshold warnings configurable per key; heading explicitly raw. Reject float sentinel and absent optional messages; units beyond logged ratios are provisional.
- Weapon settings and turret light indicators are display-only until user assigns hotkeys. Ship annunciators show actual enum status. No combat automation. No new game RPC.
- Human-readable ship labels prefer class name. Installed schema cache fingerprint uses path, size and modification time, rechecks every minute and requires reinspection after patch; not a cryptographic integrity check. Compact diagnostics delta encode history, full report remains available.

## LIVE v0.2.6

- Single searchable function picker with individual Character, Environment, Flight, Flight assistance, Flight instruments, Weapons, Ship systems, Warnings and Context entries. Legacy metric/annunciator settings resolve transparently. Control, Artwork, Diagnostics tabs; relevant settings only, live preview, no periodic reset of edited text. Per-function configuration retained if changing function and returning. Shared generated catalog removes duplicated metadata.
- Breathable atmosphere, pressure, external temperature, radiation, gravity, intoxication, G-force and atmospheric density added. Unverified units are explicitly raw. Breathable is a proto3 bool only when actor environment is present. No data is distinct from false.
- Test on-foot and EVA pages include breathable atmosphere. Existing user profiles untouched. Generated numeric/context/warning artwork is not customizable via state images. No change to game-control RPC or automatic layout routing.

## LIVE v0.2.7

Artwork import compatibility: decode normal image data URLs first, then try bitmap and object URL paths; recognize actual PNG/JPEG/WebP/GIF/BMP contents even with missing or incorrect MIME labels; preserve decoded 288px PNGs when possible, otherwise resize to PNG. 12 MB input limit, explicit import progress and errors. Existing artwork/settings unchanged. Actual embedded-browser regression requires hardware confirmation.

## LIVE v0.2.8

Stream Deck's file selector returns an encoded absolute path rather than reliably exposing browser File contents. Artwork import now resolves the selected local path, reads the actual bytes in the plugin, and transfers bounded chunks to the inspector for existing image normalization. Standard file-object fallback and a paste-path recovery field are retained. Source path is not persisted; custom art remains embedded in settings. Read-only local raster files; no network paths. Physical picker test pending.
