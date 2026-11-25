# SC Smart Deck Icon Studio v1.1

An offline Star Citizen Stream Deck icon workshop based on the owner's **original icon collection**, including the exact source-derived border shapes and a one-file full-library edition.

## Run it

1. Open `SC-Smart-Deck-Icon-Studio-v1.1-Full-Library.html` in Chrome or Edge.  This edition contains the complete 5,205-image archive locally, organized as 823 unique artworks.  Nothing is uploaded to a service.
2. Use **Icon Library** to select one white source artwork.  The original archive contains seven color families; the browser deduplicates those into one canonical identity, preserving the 741 actual white originals and clearly labeling derived or other sources.
3. Switch to **Design** to choose the background treatment, border family and composition.  The outer canvas remains black; illuminated uses the original ESP charcoal panel inside the border.
4. For new editable lettering, install or locally load **UAV OSD Sans Mono by Nicholas Kruse**.  Official source: https://nicholaskruse.com/work/uavosd.  The builder **never** substitutes a different font for typed text.  If the exact font is not installed/loaded, custom-text previews show a warning and export is blocked.  Source artwork with baked-in original lettering works without the font.
5. Type a label, choose an exact font size, and position text manually.  The builder never auto-shrinks, auto-grows or silently truncates.  Long text produces a warning.  Existing v2 recipes with `autoFit: true` are migrated without fitting.
6. Export an individual 288 × 288 PNG, a v3 recipe JSON, ON/OFF/UNKNOWN set ZIP, or a paired-button ZIP with manifest.

## New in v1.1

- **Fixed text:** pixel-exact nominal `fontSizePx` across all borders and backgrounds.  Explicit line breaks, tracking, line spacing and overflow warnings.
- **Canonical gallery:** 823 deduplicated entries selected from 5,205 PNGs.  White source variants are preferred; the gallery never displays the colored original variants.  The editor still supports seven original palette colors.
- **Fade-in border:** Reconstructed from `Unused/Camera/White/advanced-camera-control_freeview.png`.  Its corner streaks, soft gray falloff and white frame are one graphic, colored only by Border Color.
- **Illuminated background:** Derived from the original `Settings/White/flight-movement_esp-on-icon.png` reference and shown at its actual charcoal `#232323` tone.  Canvas remains black.  The panel mask does not retain the original ESP letters.
- **Shared frames:** Horizontal left/right FOV-style open caps use original source geometry.  Top/bottom and vertical-middle variants are **derived by rotation**, not presented as existing original assets.  Middle caps are extensions of the original straight rail sections.  Unsupported thick/fade shared combinations are explicitly labeled as displaying source-derived thin geometry.
- **Paired preview/export:** Two independently selected symbols and labels; common frame color, orientation, optional preview gap; export two 288px PNGs and a manifest.
- **Recipe v3:** Background treatment, complete border style, shared-edge layout, font size, and optional partner metadata.  Legacy v2 imports migrate without resizing text.

## Exact-font assurance

`UAV OSD Sans Mono` is a specific typeface.  The browser checks for an installed copy and accepts a locally selected `.ttf`, `.otf`, or `.woff` file only when its internal font-name records identify the Sans Mono variant.  This avoids silently rendering text with Consolas, Arial, or another substitute.  Fonts are stored only in your browser's local cache when available, not transferred to the project or packaged with the tool.  **No font files are included.**

## Source and building

The lightweight version and source are in private GitHub at `tools/icon-builder/`.  The full-library version is delivered separately and intentionally **is not pushed to GitHub** because it embeds the original 25MB user archive.  The included `source/` directory contains the HTML template, application JavaScript, build helper, original-based masks, and optional mask regeneration utility.  Rebuilding the **full library** requires the owner's `Star Citizen Icons.zip` in the working directory.

## Verification

Local headless Chromium tests exercised the following: 823-entry gallery from 5,205 originals; true white-only thumbnails; original Free View fade and ESP illuminated output versus original PNGs (mean absolute pixel difference under 0.2 per channel); FOV pair export with independent open edges and valid ZIP manifest; original PNG export without font; rejection of unrelated fonts; manual 34px typography invariant across eight border/background combinations using a temporary **test fixture** font; overflow warnings; v2 migration; v3 JSON; ON/OFF/UNKNOWN PNG ZIP.  **The temporary test font is not the original artist's font and is not included in any package.**  On-device testing with the actual original font is still required to verify its specific glyph shapes in your environment.

This is an offline **icon creator**.  It does not alter the LIVE Stream Deck plugin, game files or your existing profile.