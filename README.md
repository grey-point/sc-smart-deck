# SC Smart Deck (v0.2.8)

**LIVE-first Star Citizen Stream Deck plugin**, based on JB's existing nine-page Stream Deck profile and original Star Citizen icon collection.  It uses Star Citizen's *local read-only telemetry* to determine button appearance, and sends your **existing configured hotkeys** to operate the game.  No PTU-only game-control RPC is called.

**Experimental, 24 November 2026:** 11 local unit/integration tests pass, including fake gRPC telemetry, button events and simulated keyboard dispatch.  **The Windows keyboard helper and physical Stream Deck have NOT yet been tested against Star Citizen LIVE.**  Windows `SendInput` may be ignored by the game/anti-cheat or require timing adjustments.  Treat the release as a test build, not a confirmed working replacement for your conventional hotkeys.

## Install

1. Back up your current Star Citizen Stream Deck profile in Stream Deck Preferences → Profiles → Export.  Your original exported copy is not modified by this project.
2. Exit the RSI Launcher and Star Citizen completely.  In PowerShell run `setx GRPC_CLIENT_SERVER_ENABLED true`.  Restart the launcher and Star Citizen **LIVE** (4.10.3 as of this build).  Telemetry starts when your character spawns.  No `user.cfg` edit is required for this LIVE configuration.
3. Double-click the packaged `SC-Smart-Deck-0.2.0.streamDeckPlugin`, if accepted by Elgato.  Alternatively package with the official Stream Deck CLI (see below).  **The downloadable package is experimental and has not been validated by Elgato's CLI.**
4. In Stream Deck, select your existing Star Citizen profile or make a disposable test copy.  Drag **Star Citizen → Smart Ship Control** to an unused key.  Choose the ship system in its property inspector.
5. The default keyboard shortcut comes from the actual *Star Citizen.streamDeckProfile* provided by the owner, not the game's presumed default bind.  If you've changed a binding, type the correct shortcut into the button settings, e.g. `N`, `Alt+[`, `Alt+'` or `B`.
6. Do not set a custom key icon with Stream Deck's standard icon picker.  Use the plugin's **Image when ON**, **Image when OFF**, **Image for STEALTH** (when available), and **Image when UNKNOWN** selectors; normal Stream Deck icon overrides can defeat dynamic `setImage()` updates.
7. **Keep Star Citizen in the foreground** when pressing a plugin button.  This is enforced by our local Windows keyboard helper, preventing accidental keypresses in other applications.

## Supported systems (24)

| Group | Telemetry-driven systems | Profile-derived keyboard fallback |
| --- | --- | --- |
| Flight | Gear, lights, VTOL, wing/ship transformation, NAV/SCM master mode | `N`, `L`, `K`, `'`, `B` |
| IFCS | Decoupled, G-Safe, ESP, cruise, proximity assist, advanced HUD, flight light amplification | `C`, `/`, `.`; other shortcuts deliberately unassigned |
| Ship | Doors, door locks, port locks | `;`, `Alt+[`, `Alt+'` |
| Power | Main, engines, shields, weapons, coolers, life support, gravity generators, sensors, shield emitters | `U`, `I`, `O`, `P`; others unassigned |

**Important:** The API does **not** expose a separate *port-lock* state, so this is a keyboard-only control with an UNKNOWN indicator.  Door and door-lock state fields exist but may not be transmitted in LIVE; their configured hotkeys still work independently of telemetry.  Some ships do not report transformation or other state fields.  The plugin shows UNKNOWN or UNAVAILABLE instead of assuming a result.

While the ship's state is **known** and a button is pressed, the icon changes only when telemetry reports the new state.  While the state is **unknown**, the button can still send its valid configured hotkey, but cannot claim an on/off result.  Pressing a display-only button sends nothing.

The default images use a carefully selected **subset of the original user-supplied PNGs** (not the entire 5,205-file collection).  No new icon visual standard is introduced in this version.  For functions without an appropriate pair of existing images, UNKNOWN artwork is used until custom icons are assigned.  Wing transformation is a generic control for the Scorpius, Reliant, Corsair, and other applicable ships; whether LIVE reports transformation state is ship-dependent.

## Source and local tests

Required: Node.js 22 or newer for local tests; Stream Deck app 7.1 or newer; Windows 10 or 11 for actual keyboard input.

```powershell
npm run check
npm test
```

Tests cover protobuf decoding, known status mappings, control availability, original hotkeys, shortcut validation, simulated Stream Deck state updates and keyboard dispatch, and a local mock gRPC telemetry server.  The native Windows `SendInput` call itself cannot be tested in Linux and requires an on-device integration check.

If using Elgato's official CLI (requires access to its npm package):

```powershell
npm run validate
npm run pack
```

The source archive includes the complete `.sdPlugin` folder, PNG images and Windows helper.  Double-clicking the `.streamDeckPlugin` package **may fail if Elgato requires official packaging**.  If that happens, do not alter your real profile; report the exact error.  A fresh official package can be produced using `streamdeck pack`.

## Architecture and safety

- `bin/proto.js`: minimal dependency-free protobuf/gRPC frame decoder.
- `bin/game.js`: read-only local HTTP/2 `TelemetryStream`, three-second per-section freshness, retry.
- `bin/state.js`: 24 system mappings, NAV/SCM and flight/crew context helpers.
- `bin/input.js`: Windows hotkey parser and bounded execution of the native helper.
- `native/SendHotkey.ps1`: Windows `SendInput` helper.  Sends only allowlisted virtual-key combinations, and only if foreground process is `StarCitizen.exe`.
- `bin/plugin.js`: Stream Deck WebSocket actions, image caching, conservative state confirmation, live property inspector status.
- `ui/index.html`: per-key ship function, optional display-only mode, keyboard shortcut and optional custom state images.

The plugin does not write to Star Citizen files, inspect the game's process memory, contact an Internet server, or send PTU `TriggerGameAction` commands.  It does not automate self-destruct, eject, or combat fire.  The only input is the exact per-key user-selected shortcut.  It does not offer helmet-equipped, inventory, or cargo states because CIG's telemetry does not expose them.

## Not implemented yet

- Automatic page switching between **Combat / Flight / On Foot / Stealth**: the raw API contains SCM/NAV and seat state, but Elgato restricts `switchToProfile` to profiles shipped with the plugin.  An edited, explicitly user-approved copy of the existing nine-page profile will be required.  This build deliberately does not modify the profile or pretend it can navigate arbitrary pages.
- One-click migration of existing 175+ hotkey actions, 5,205-icon searchable library, ship-aware artwork, numeric cockpit gauges.
- Verified real-game compatibility for every function and every ship.

## References

- [Community extracted 5.0 schema](https://github.com/Sokren/sc-telemetry-deck/blob/main/schema/sc_extrait.proto), used to establish field numbers; LIVE field population still requires verification.
- [Elgato Stream Deck SDK](https://docs.elgato.com/streamdeck/sdk/references/websocket/plugin/), including the restriction on switching to user-defined profiles.

All included original Stream Deck artwork was supplied by the user for private use in this project.  Star Citizen and Elgato are trademarks of their respective owners.  This is an independent, unofficial plugin.

## LIVE v0.2.1 control fixes

- Master-mode (`B`) keyboard fallback now holds the key for 550 ms rather than a 60 ms tap, matching the LIVE long-press binding.  Other controls retain 60 ms.  Windows actual game validation is still required.
- The unused STEALTH enum is not presented as a selectable master mode; only SCM and NAV are recognized.
- Wing transformation (`\'`) continues to send the original profile hotkey, but the indicator remains UNKNOWN/UNAVAILABLE if the LIVE telemetry stream lacks the `transformation` field.  No optimistic state switching.
- The original/default image mappings are **unchanged**, pending explicit review of the existing icon archive and the owner’s preferences.

## Diagnosing unreported states in LIVE

Open a Smart Ship Control key in Stream Deck and expand **LIVE telemetry diagnostics**.  The panel displays a refreshed, copyable snapshot of raw landing gear, VTOL, transformation, and master-mode fields.  Values are numeric protobuf enums or `null` if the game is not transmitting them.  To troubleshoot a ship, copy the snapshot, operate a control in-game, and copy a second snapshot.  A missing telemetry field is a game-data limitation, not evidence that the keyboard command failed.  This panel does not transmit anything or expose sensitive game/account data.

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
