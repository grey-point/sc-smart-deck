# Telemetry and implementation notes

The following notes describe the original runtime baseline and diagnostic procedure. The supported function list has expanded since the initial 24-system design; use the current generated catalog for available functions.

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

## Diagnosing unreported states in LIVE

Open a Smart Ship Control key in Stream Deck and expand **LIVE telemetry diagnostics**.  The panel displays a refreshed, copyable snapshot of raw landing gear, VTOL, transformation, and master-mode fields.  Values are numeric protobuf enums or `null` if the game is not transmitting them.  To troubleshoot a ship, copy the snapshot, operate a control in-game, and copy a second snapshot.  A missing telemetry field is a game-data limitation, not evidence that the keyboard command failed.  This panel does not transmit anything or expose sensitive game/account data.
