# SC Smart Deck Button Studio

This folder contains the **last released and verified Button Studio v2.1.9** and its plugin-transfer bridge.  The active `sc-smart-deck` runtime lives elsewhere in this repository and is not modified by these files.  The unfinished v2.1.10 border audit is deliberately not deployed.

## Open from GitHub Pages

Pages publication is disabled. Use the offline build below until explicit owner approval.

**Privacy:** GitHub Pages content is generally publicly reachable even if this repository is private.  This site contains original Star Citizen-derived graphics, a user-supplied font and historical Auto Pages artwork.  Review the exposure before enabling Pages.  This setup never makes the underlying repository public.

## Build locally

`python button-studio/src/build.py`

The output is `button-studio/release/index.html`, fully self-contained, with no runtime CDN requirement.  Large original source JSON files are losslessly stored in numbered Base64/GZIP chunks in `src/data-parts/` to keep GitHub file updates manageable; `build.py` reassembles them automatically.

## Saved designs

Browser-local drafts use the existing `sc-smart-deck-v2-config` key.  **Upgrading on the same GitHub Pages URL and browser profile preserves these drafts**, assuming browser storage remains available and schema compatibility is maintained.  They are not GitHub-committed and they are **not synchronized across computers or browsers**.  Use the Studio's **Back up project** and **Import** options when moving from a downloaded `file://` release or another device.  Keep a backup before major upgrades.  No user project data is published by this workflow.

## Local one-click plugin generation (development candidate)

On Windows, run `Open-Button-Studio.cmd` in this directory from a complete repository checkout. Requires Python 3.10+; no pip packages. It opens Studio at `http://127.0.0.1:8765`. Keep the launcher open while working. Click **Generate plugin** to download a new .streamDeckPlugin built against the exact archived original. No intermediate ZIP selection, no separate bridge step, and no installation.

The local server uses a stable origin for browser saves, verifies the original archive, accepts only same-origin authenticated transfer requests and calls the existing bridge in an isolated temporary directory. Nothing is uploaded externally. If migrating from a standalone file or previous URL, back up your project and import once into the local Studio.

## Plugin delivery (standalone fallback)

`button-studio/bridge/` retains the existing Python/PowerShell plugin builder.  In standalone HTML use **Export to plugin**; the bridge applies the generated transfer archive to an independently supplied `.streamDeckPlugin`, producing a new package.  Publishing this website does **not** install or alter the plugin or the Auto Pages profile.  Do not store a personalized `streamDeckProfile` in this web directory.
