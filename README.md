# SC Smart Deck

Star Citizen Stream Deck plugin with read-only LIVE telemetry, dynamic button artwork and Windows keyboard fallback. The plugin and Button Studio are separate parts of this repository.

The runtime on `main` is v0.2.8; [Button Studio](button-studio/) is v2.1.9. Both are experimental. Local tests do not establish compatibility with physical Stream Deck hardware or every game build.

## Install and test the plugin

1. Export a backup of your existing Stream Deck profile.
2. Close Star Citizen and the RSI Launcher. In PowerShell, run `setx GRPC_CLIENT_SERVER_ENABLED true`. Restart the launcher and Star Citizen; telemetry begins when your character spawns.
3. Install a packaged plugin using the Stream Deck app. If the experimental package is rejected, build with the official CLI.
4. On a test copy of your profile, add the Star Citizen Smart Ship Control action. Select a function, confirm the hotkey matches your game binding and configure artwork in the plugin inspector.
5. Keep Star Citizen in the foreground when testing controls.

Controls report the state received from telemetry. Missing or unsupported data is shown as UNKNOWN or UNAVAILABLE rather than inferred from a keypress. Some functions are display-only. The Windows keyboard helper sends configured shortcuts only to the game in the foreground.

## Repository layout

- [com.jbj.sc-smart-deck.sdPlugin/](com.jbj.sc-smart-deck.sdPlugin/): runtime, telemetry decoder, keyboard helper and property inspector.
- [button-studio/](button-studio/): artwork and button configuration editor, assets and plugin-transfer bridge. Its README explains local builds, publishing and browser-local draft backups.
- [tools/](tools/): catalog, artwork and profile build tools.
- [tests/](tests/): automated tests.
- [docs/](docs/): specifications and technical notes.
- [CHANGELOG.md](CHANGELOG.md): historical runtime changes.

## Development

Node.js 22 or newer is required. Physical keyboard input requires Windows; the original documented Stream Deck requirement is app version 7.1 or newer.

```sh
npm run check
npm test
npm run validate
npm run pack
```

The last two commands use Elgato's CLI. The [Button Studio README](button-studio/README.md) covers its separate Python build and plugin transfer process.

The searchable function catalog covers flight, ship systems, instruments, character, environment, weapons and warnings. Verify telemetry availability, enum meanings and units against the installed LIVE build before relying on a state. Preserve original hotkey bindings and artwork, and distinguish local test results from runtime validation.

See [telemetry notes](docs/telemetry-notes.md) for diagnostic procedures and earlier architecture details. Existing user profiles are not automatically migrated or modified. Automatic profile routing and comprehensive ship-specific validation remain outstanding on this baseline.

Star Citizen and Elgato are trademarks of their respective owners. This is an independent, unofficial plugin.
