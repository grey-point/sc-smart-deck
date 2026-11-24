# SC Smart Deck Icon Studio v1.0

Standalone, offline icon editor built around the user-supplied Star Citizen icon collection (5,205 PNGs).  Open `SC-Smart-Deck-Icon-Studio-v1.0.html` in a current version of Chrome or Edge.

**The 5,205-icon filename index is built in.**  The original imagery is *not* all embedded in the HTML.  Click **Icon Library → Load original ZIP** and choose your own `Star Citizen Icons.zip` (included with the Full Kit download).  The imported ZIP remains local and is cached in browser storage when available, so it normally needs loading only once.  Fifteen featured originals are already embedded.

## Features

- Fixed black background.  Thin border, thick caution-striped border, or no border.  The **entire** selected border is one graphic and gets one border color, including its inner edge.
- Interior color applies only to glyph and lettering.
- Exact original-artwork mode, editable label mode, symbol-only mode, or text-only mode.
- Up to three lines of text, automatic fit, font/size/tracking/line-height/position, glyph crop/scale/position.
- Optional local UAV OSD Sans Mono loading (font not distributed).  Baked original lettering retains the exact font.
- Search by name/path/category across all 5,205 originals, category/color filters, favorites, lazy gallery thumbnails, individual image import.
- Autosave current session, saved recipes, recipe JSON import/export, copy shorthand, undo/redo.
- 288×288 PNG export and ON / OFF / UNKNOWN three-icon ZIP with manifest.  Indicators depict current state only when confirmed by game telemetry.
- No upload, network access, profile changes, installed plugin modifications, or executable installers.

## Known limitations

- Source images whose artwork is physically connected to the source border may require a manual symbol crop.  The border extraction recognizes a frame-sized connected component and strips it entirely; image-by-image quality depends on the original source geometry.
- Original glyphs remain source artwork.  Editable custom text uses local system fonts unless you load the original UAV OSD Sans Mono font yourself.
- If the ZIP archive is not loaded, the full 5,205 item catalog can be searched but its nonfeatured artwork cannot be previewed or selected.
- All image archive bytes remain on-device, although browser storage policies might clear the locally cached ZIP.

## Distribution formats

1. **All-in-one HTML (recommended):** `SC-Smart-Deck-Icon-Studio-Full-Library.html` includes all 5,205 original PNGs as an embedded compressed ZIP.  Open the file directly.  No library import or network needed.  File size ~34 MB and initial load takes several seconds on typical hardware.
2. **Lightweight HTML:** `SC-Smart-Deck-Icon-Studio-v1.0.html` includes all filename metadata and 15 featured source designs.  Import `Star Citizen Icons.zip` once to load full previews; the browser attempts to retain the archive locally for future sessions.
3. **Complete Kit ZIP:** includes the lightweight HTML, the original user-provided ZIP and this README.  Extract and load the ZIP through the app.

## Source control

A lightweight version of the tool can be kept in the private `grey-point/sc-smart-deck` repository under `tools/icon-builder/`.  **Do not commit the full original 5,205-file source archive or the all-in-one HTML to a public repository.**  The user's bundled artwork is private material.