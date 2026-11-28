# SC Smart Deck Button Studio

Download the private CI test artifact, extract the single HTML file, and open it in a current browser, design buttons, click **Generate plugin**, and download the installer. No local Python, server, repository checkout, or manual transfer required for users.

## Build (maintainers only)

`python button-studio/src/build.py` produces the self-contained `button-studio/release/index.html`. The build verifies the original installer and prepares the same runtime hooks as the validated Python bridge. The browser packages the prepared runtime and Studio artwork using the existing ZIP writer. No external network calls are needed during generation. The reference Python bridge remains for independent validation and recovery, not as a user prerequisite.

## Saved designs

Designs remain in browser-local storage under the existing project key. Moving to a different file path or browser may require importing an existing project backup. Keep the downloaded HTML at a stable location. No user projects are uploaded.

## Test download and installation

No hosting is planned. Download the private GitHub Actions artifact named SC-Button-Studio-v2.2.1 after validation succeeds. Extract the HTML and open it in a modern Chromium browser. Generation downloads a package only; it does not install it or modify your current Auto Pages profile. Current hardware/LIVE testing is still required.

## Approved defaults
The exact owner backup is preserved in src/approved-defaults.json. Fresh projects start with its presets, threshold rules, palettes, folders, and legacy library. Local edits take precedence; Reset returns to the approved design. Backups include effective presets and overrides. The installer includes plugin states; conventional profile buttons/folders are exported as PNGs, not installed automatically.

The generated profile is named Star Citizen - Auto Pages. Existing conventional profile button designs are now included through exact mapped PNG replacements. Unassigned custom folders remain PNG exports until assigned a slot. Back up the installed profile before testing the generated installer; it does not edit your installed profile in place.

## v2.2.2
Generate plugin uses a new four-part version on each generation (0.3.UTC-day.two-second-build; monotonic in the same browser). Export profile separately downloads the same updated Auto Pages profile included in the installer. Existing installed profiles are not automatically overwritten; back them up before reimporting or replacing. Unassigned folders remain unassigned. Verify auto-switch routing on actual hardware.
