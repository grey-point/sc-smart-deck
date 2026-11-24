# SC Smart Deck: Icon Studio design contract

## Layer vocabulary

| User term | Exact meaning |
| --- | --- |
| Background | Always pure black (`#000000`).  It cannot be changed. |
| Border | One original **thin frame** graphic.  The border color applies to its entire shape. |
| Thick border | One original **caution-striped heavy frame** graphic, **including the inner outline**.  The border color applies to the entire frame.  No separate inner-border controls. |
| No border | Do not render a frame. |
| Interior | The glyph and lettering, never a filled panel.  Interior color changes both. |
| Current-state icon | Depicts an actual reported state; do not assume a keypress succeeded. |
| Action icon | Depicts the action performed when pressed, where confirmation is unavailable. |
| Neutral icon | Does not assert a state; appropriate for missing or stale telemetry. |

`white thick border · green interior · POWER` means a pure-black canvas, the **complete** original white caution-striped frame, and green power symbol plus POWER lettering.  The center stays black, not green.

## Format and controls

- **Canvas/export:** 288 × 288 PNG, pure black RGBA background; 72px key preview.
- **Palette:** White `#FFFFFF`, Blue `#009EE2`, Green `#00FE00`, Red `#FE0000`, Orange `#FE7E00`, Yellow `#FEFE00`, Purple `#FE00FE` plus custom hex colors.
- **Content modes:** exact original symbol + text; extracted symbol + editable text; symbol only; text only.
- **Text:** up to three lines; explicit line breaks; automatic fit, adjustable size/tracking/line spacing/vertical position, case setting; system fallbacks or a locally supplied UAV OSD Sans Mono font.  No font files bundled.
- **Art positioning:** symbol cut at source separation line, scale, horizontal/vertical offsets.  Source-border extraction is shape-based rather than using rectangular corner masks.
- **Original icon library:** filenames and categories for the 5,205 PNG files provided by the user are indexed locally.  Source artwork can be imported as its original ZIP or is preloaded in the optional all-in-one edition.  Category, color, name search, gallery thumbnails and favorites.
- **Portable recipes:** JSON version 2 includes black background, artwork identity, border/interior colors, text, crop and formatting.  Saved locally in browser; export/import for portability.
- **Three-state sets:** ON, OFF, UNKNOWN, each with its own border/interior colors and optional label; ZIP contains 3 PNGs and manifest.json.  The runtime plugin should only display ON/OFF where real telemetry confirms the state.

## Scope

The Icon Studio is a separate, offline design tool.  It does **not** alter Stream Deck profiles, Star Citizen game files, the runtime plugin's control bindings, or installed art automatically.

The original ZIP was supplied by the user.  It is not a public license grant; do not publish the complete original archive.  The all-in-one edition is for the owner's local/private use.  Generated icons may contain third-party artwork.  The user must retain appropriate rights to any exported images.