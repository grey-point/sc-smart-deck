# SC Smart Deck Button Studio

This folder contains the **last released and verified Button Studio v2.1.9** and its plugin-transfer bridge.  The active `sc-smart-deck` runtime lives elsewhere in this repository and is not modified by these files.  The unfinished v2.1.10 border audit is deliberately not deployed.

## Open from GitHub Pages

When the repository owner has configured **Settings → Pages → Build and deployment → GitHub Actions**, the workflow at `.github/workflows/button-studio-pages.yml` builds this source on pushes to `main` and publishes the result at the repository's Pages URL, normally `https://grey-point.github.io/sc-smart-deck/`.

**Privacy:** GitHub Pages content is generally publicly reachable even if this repository is private.  This site contains original Star Citizen-derived graphics, a user-supplied font and historical R5 artwork.  Review the exposure before enabling Pages.  This setup never makes the underlying repository public.

## Build locally

`python button-studio/src/build.py`

The output is `button-studio/release/index.html`, fully self-contained, with no runtime CDN requirement.  Large original source JSON files are losslessly stored in numbered Base64/GZIP chunks in `src/data-parts/` to keep GitHub file updates manageable; `build.py` reassembles them automatically.

## Saved designs

Browser-local drafts use the existing `sc-smart-deck-v2-config` key.  **Upgrading on the same GitHub Pages URL and browser profile preserves these drafts**, assuming browser storage remains available and schema compatibility is maintained.  They are not GitHub-committed and they are **not synchronized across computers or browsers**.  Use the Studio's **Back up project** and **Import** options when moving from a downloaded `file://` release or another device.  Keep a backup before major upgrades.  No user project data is published by this workflow.

## Plugin delivery

`button-studio/bridge/` retains the existing Python/PowerShell plugin builder.  From Studio use **Export to plugin**; the bridge applies the generated transfer archive to an independently supplied `.streamDeckPlugin`, producing a new package.  Publishing this website does **not** install or alter the plugin or the R5 profile.  Do not store a personalized `streamDeckProfile` in this web directory.
