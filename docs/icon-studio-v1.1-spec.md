# SC Smart Deck Icon Studio v1.1
## Implementation specification | 24 November 2026

**Status:** Implemented in Icon Studio v1.1, with local browser regression tests passing.  Original-font visual validation on the user's computer remains outstanding.  Applies to the offline Icon Studio editor, not the Star Citizen LIVE Stream Deck runtime plugin.  This document supersedes the conflicting v1.0 behavior described below, while preserving all unaffected v1.0 functions.

### 1. Invariants and terminology

- Export remains **288 × 288 pixels**, PNG.  The **canvas** behind all visual layers is pure black (`#000000`).
- A **border** is one complete, inseparable frame graphic, including every constituent line, corner, caution stripe, and inner edge.  **Never** expose a separate “inner border” parameter or allow interior recoloring to affect any frame pixels.
- **Interior artwork** means the icon glyph and lettering.  Interior color does not color the frame, the canvas, or the interior background panel.
- A **background treatment** is a separate optional layer *inside* the frame.  It may be **black** or **illuminated** without changing the black outer canvas.  This expands the earlier “black background only” contract without producing colored outer backgrounds.
- **Current-state** icons assert only telemetry-confirmed state; **action** and **unknown** remain separate semantic roles.  These are metadata and do not imply that clicking the editor changes in-game states.
- A source file is authoritative for its geometry.  Preserve the supplied art's corners, stroke thickness, caution strips, glow falloff, and shared-edge geometry instead of replacing it with generic SVG approximations.

### 2. Exact, fixed-size typography

**Requirement T-1:** An editable label's `fontSizePx` is the final nominal font size on the 288px export canvas.  Rendering **must never silently enlarge or shrink** this font to fit available space.  The 72px key-size preview is an ordinary 4× display reduction of the *entire* exported image, not a second typography layout pass.

- Remove `autoFit` as an operative feature; hide or remove its checkbox.  Previously saved `autoFit: true` recipes must load with unchanged configured `fontSizePx` and no automatic fitting.
- Manual font size, tracking, line spacing, alignment, vertical position, and line breaks remain supported.  Text may optionally wrap at word boundaries *without* changing font size, but never replace explicit newlines or re-scale text.  Prefer explicit newlines in v1.1.
- Detect and **visibly warn** about bounding-box overflow, clipping against frames, or more than three lines.  Do not crop characters silently.  A warning does not modify the recipe or font size.  Preview the actual result, including any unavoidable canvas clipping.
- Use one deterministic layout path for preview, PNG export, saved recipe, and state-set export.  Wait for a loaded font before export; if the requested font is unavailable, show a fallback-font status rather than claiming exact typeface matching.
- The supplied **UAV OSD Sans Mono** may be loaded from the user's local file; do not redistribute its files with the builder.  Original baked-in source lettering retains its existing pixels and is not reconstructed with text rendering.
- `fontSizePx` is stored as an integer/number within a defined range, independent of symbol scale and frame style; switching a border or source glyph must not change it.

**Acceptance T:** Enter `FLIGHT READY`, set 34px, switch among no/thin/thick/fade borders and black/illuminated background, export each.  All editable glyphs must be rendered using the same **34px font**, with the same tracking and line spacing.  A deliberately overlong word warns instead of shrinking.  A recipe with legacy `autoFit:true` behaves identically to `autoFit:false`.

### 3. One canonical white-only source gallery

**Requirement L-1:** The library presents only **white** thumbnails.  The seven source palette folders are implementation details, not seven separately selectable gallery entries.  Keep all original source bytes available for import and compatibility, but default browsing is **one logical asset per name/category**.

Source archive audit for v1.1 planning:

- **5,205** PNG files total.
- **823** canonical identities after stripping only recognized palette directory components (`White`, `Blue`, `Green`, `Red`, `Orange`, `Yellow`, `Purple`) from the key.  This is an observed archive count, not the number of guaranteed fully unique silhouettes.
- **741** canonical identities have a real `/White/` source file.
- **82** canonical identities have no `/White/` source (including custom/uncolored artwork and a few color-only variants).  They must not disappear or be falsely called original-white assets.

**Canonical key:** normalize `category[/subfolder]/basename.png` by removing one recognized *palette directory only*, preserving case-insensitive filename identity, actual category, subfolder hierarchy, and filename suffixes such as `-icon`, `-text`, and `-on` which can represent different art.

Gallery selection precedence: (1) original `/White/` PNG, if present; (2) an existing uncolored neutral/white PNG; (3) a **derived white preview** rendered from a color variant, marked as derived; (4) for artwork that cannot be reliably separated (e.g., baked multi-color effects), show a neutral placeholder with “manual cleanup needed”, not a misleading silhouette.  In all cases, gallery tiles use white-only artwork, not a tinted theme or color-family swatch.  The **editor** still permits independent border and interior colors.

- Search over name, category, symbolic keywords and legacy aliases.  Search results should not repeat the same asset seven times.
- Preserve favorites, source identity, and recipes when canonicalizing existing library selections.
- Source color may be recorded privately for provenance but must not affect the gallery display.
- Explicitly separate source *selection* from editor *color settings*.
- Paging/virtualization must keep browsing responsive in the full embedded library edition.

**Acceptance L:** Searching `flight-movement_esp-icon`, `freeview`, or `increase-field-of-view` displays **one** white entry for each canonical source file rather than seven color copies.  A custom asset without a white directory is retained using a truthful derived/cleanup presentation.  Selecting a source does **not** overwrite the selected interior/border color recipe.

### 4. Border families and fade-in frame

**Requirement B-1:** `border.style` supports:

| Style | Geometry contract |
| --- | --- |
| `none` | No border pixels. |
| `thin` | Complete original single-line rounded-square frame. |
| `thick` | Complete original caution-striped frame **including its original inner outline**.  One indivisible border mask. |
| `fade` | Source-derived **fade-in** border, with the white outer rounded frame, four diagonal corner accents, and its original soft inward gradient as a single visual family. |

**Authoritative fade reference:** `Star Citizen Icons/Unused/Camera/White/advanced-camera-control_freeview.png`.  Its edge glow/fade extends inward to black; it is not simply a thin border with a blur filter.  The four diagonal corner marks are part of the fade frame's visual identity.  No red/green contamination may appear in any component of its border after interior recoloring.

- Distinguish geometry/alpha from luminance: preserve grayscale intensity and alpha falloff when tinting source-derived fade artwork; do not threshold the gradient to an opaque flat-color ring.
- `border.color` tints the entire visible border family consistently.  Caution stripe voids remain black where the source uses black.
- Mask extraction must prevent any source glyph or old-frame remnants from appearing inside the newly selected frame.  Validate on both `Flight Ready` and `Power` presets, as in previous border bugs.
- Border style is independent of `background.treatment` and `layout`.

**Acceptance B:** The white fade frame reproduces the original free-view family at native 288px, including the corner streaks and fade into black.  On a red interior icon, no red pixels appear in the frame or its corners.  On thick border, the complete inner outline remains the same color as the border with no independent setting.

### 5. Illuminated background treatment

**Requirement BG-1:** Support `background.treatment = 'black' | 'illuminated'`.  The base canvas **always remains black**.  The illuminated mode fills only the interior area inside the frame, using a source-derived charcoal panel, while keeping the surrounding outside-canvas background black.

**Authoritative examples:**

- Black: `Star Citizen Icons/Settings/White/flight-movement_esp-icon.png`.
- Illuminated: `Star Citizen Icons/Settings/White/flight-movement_esp-on-icon.png`.

The illuminated ESP original has a predominantly neutral charcoal inner panel (**RGB 35,35,35** in the sampled interior, `#232323`); it is **not** a neon green fill, a generalized glow, or an RGB-tinted canvas.  Preserve the source panel's corners/coverage and avoid covering the white ESP inset box or text.

Render order: (1) always-black canvas, (2) background treatment inside the content area, (3) unified frame, (4) interior glyph and labels.  For fade and shared-edge frames, clip the panel to their actual supported coverage; do not flood open/absent edges or corners.

**Acceptance BG:** Toggle ESP source between black and illuminated.  The interior panel changes from black to the reference charcoal tone, while white ESP text, inner symbol frame, outer border, and black external canvas remain unchanged.  Export contains no gray outside the intended frame footprint.

### 6. Shared-edge / multi-key border geometry

**Requirement S-1:** Adjacent controls can be visually connected by sharing **a continuous open-sided border composition**.  Do **not** draw two complete rounded-square frames side by side, and do not draw a dividing line at the join.  The original open side is intentional.

**Authoritative horizontal pair:**

- Left cap, **open right**: `Star Citizen Icons/Unused/Camera/White/advanced-camera-control_decrease-field-of-view-icon.png` (FOV-).  Draw left vertical curve and full top/bottom rails that continue to the right edge.
- Right cap, **open left**: `Star Citizen Icons/Unused/Camera/White/advanced-camera-control_increase-field-of-view-icon.png` (FOV+).  Draw right vertical curve and full top/bottom rails continuing from the left edge.

**Terminology is explicit:** `open right` means the frame is absent on the right edge; it is the **left end of a horizontal pair**.  `open left` means the frame is absent on the left edge; it is the **right end**.  Avoid ambiguous UI labels like “shared-right” without an accompanying open-edge explanation.

**v1.1 UI presets:**

| Preset | Open edges | Intended role |
| --- | --- | --- |
| Standalone | none | Independent complete border |
| Left cap | right | Leftmost button in horizontal group |
| Right cap | left | Rightmost button in horizontal group |
| Top cap | bottom | Topmost button in vertical group |
| Bottom cap | top | Bottommost button in vertical group |
| Horizontal middle | left + right | Intermediate button between horizontal caps |
| Vertical middle | top + bottom | Intermediate button between vertical caps |

A manual edge-bitmask editor can be deferred after the above presets, but the renderer's internal model should support `openEdges: ['left','right','top','bottom']` for 2-D groups.  With multiple open edges, do not assume any generic corner-radius solution is faithful to the archive; use approved mask templates or explicitly classify as a generated extension rather than an original asset.

- `border.style` (thin, thick, fade) and `openEdges` are orthogonal in the **data model**, but **not all combinations are automatically validated as original artwork**.  v1.1 must mark unsupported combinations clearly and avoid implying exact reconstruction.  The source FOV pair proves open-sided **thin** border geometry only.
- Provide preview modes for one key, **2×1 horizontal pair**, and **1×2 vertical pair**.  Simulate a configurable key gap for context only; exported PNGs always remain independent 288px key images with no gutter.
- Paired preview should let the user view both icons and choose each icon's source/label independently, with a shared border-color control.  Orientation and group association should be serialized.
- On a pair, top/bottom rails meet the open edge with aligned stroke weights; do not add a new rounded cap at the joining seam.

**Acceptance S:** Export FOV- using `left cap/open right` and FOV+ using `right cap/open left`.  In a two-key horizontal preview, the top and bottom rails form one visual family with **no visible vertical seam or doubled border**.  Repeat analogously for a vertically paired set (top/bottom), using validated vertical masks or flagging them as newly constructed and pending visual approval.  A three-key horizontal set uses middle open-left+open-right geometry without extra end caps.

### 7. Updated editor controls and workflow

**Canvas / background**: black-canvas notice; `Black` / `Illuminated` treatment selector; visual preview.

**Border**: `None`, `Thin`, `Thick`, `Fade-in`; shared-frame preset (`Standalone`, `Left cap`, `Right cap`, `Top cap`, `Bottom cap`, `H middle`, `V middle`); complete-border color swatch.  No inner-border color input.

**Interior**: white-only source gallery; chosen source identity; symbol-only/exact-source/editable label/text-only composition; independently colored interior glyph/label; symbol scaling and position.  A full palette remains available in the *editor*, not in the *library*.

**Text**: editable label with preserved explicit newlines; `Font size (px)` numeric control, tracking, line spacing, vertical placement; font-source/fallback indicator and a non-destructive overflow warning.  Remove the `Auto fit text` checkbox and auto-fit algorithm.

**Preview / export**: full-size 288px preview and 72px key thumbnail; multi-key pair preview; PNG export; multi-key ZIP; ON/OFF/UNKNOWN state-set ZIP; JSON import/export with compatibility migration.  Keep the editor entirely offline.

### 8. Recipe schema v3 (proposed)

```json
{
  "format": "SC-SMART-DECK-ICON-RECIPE",
  "version": 3,
  "canvas": { "width": 288, "height": 288, "color": "#000000" },
  "background": { "treatment": "illuminated" },
  "border": {
    "style": "thin",
    "color": "#FFFFFF",
    "layout": "left-cap",
    "openEdges": ["right"]
  },
  "interior": {
    "assetId": "Unused/Camera/advanced-camera-control_decrease-field-of-view-icon.png",
    "color": "#FFFFFF",
    "composition": "editable"
  },
  "text": {
    "value": "FOV-",
    "font": "local-uav-osd-sans-mono",
    "fontSizePx": 34,
    "trackingPx": 0,
    "lineSpacing": 1.12,
    "y": 220,
    "align": "center",
    "uppercase": true
  },
  "role": "action",
  "group": { "id": "fov-adjustment", "orientation": "horizontal", "position": 0 }
}
```

- `canvas.color` must be `#000000` on import; arbitrary outer background colors are unsupported.
- `background.treatment` never changes `canvas.color`.
- `border.color` applies to the complete mask, including the inner outline.
- `text.fontSizePx` is **invariant** under all automatic operations.
- `border.openEdges` describes missing edges, not which neighboring side is drawn.
- `group` metadata is optional for standalone icons, but required for coherent multi-key ZIP exports.
- A recipe must remain usable without its original archive; if an asset is missing, report it rather than substituting another image silently.

**Migration from v2:** Map `size` → `text.fontSizePx`, `borderStyle` → `border.style`, `borderColor` → `border.color`, `interiorColor` → `interior.color`, existing artwork identifier → canonical asset ID, `autoFit` → ignored.  Default `background.treatment='black'`, `border.layout='standalone'`, and `border.openEdges=[]`.  Keep a non-destructive original JSON backup; importing old recipes must not change the source asset silently.

### 9. Validation matrix and release gate

Before releasing v1.1, all of the following must pass in Chrome and Edge with **actual original source assets**:

1. **Fixed text:** exact 34px text persists across every border mode, background treatment, preview, PNG, and state-set export; overflow warns but never shrinks.
2. **White-only library:** one source tile per canonical icon; all 823 canonical identities remain discoverable.  Sources without original White are transparently labeled as derived/cleanup as appropriate, not silently dropped.
3. **Fade-in:** compare exact Free View source characteristics at 288px; preserve light falloff and diagonal accents, no interior-color leakage.
4. **Illuminated:** ESP OFF/ON reference pair shows black versus `#232323` panel inside the frame only; no gray elsewhere.
5. **Horizontal pair:** FOV- and FOV+ match source cap geometry, with correct open edges and no double line or seam in the pair preview.
6. **Vertical pair:** top/bottom cap geometry aligns without a seam in a 1×2 preview; identify which assets are reconstructed rather than source-exact.
7. **Unified frame:** thick caution-striped frame, including its inner outline, receives only border color.  No extra “inner border” property or source-corner contamination.
8. **Color independence:** original white gallery items remain white regardless of last-selected editor colors.
9. **Round-trip:** v3 recipe JSON, v2 migration, saved presets, undo/redo, and ON/OFF/UNKNOWN ZIP render deterministically at 288px.
10. **Safety and isolation:** no unexpected network access, no source ZIP or font publication, no modification of the running Star Citizen plugin or existing Stream Deck profile.

### 10. Release sequencing

**v1.1 required:** fixed-size text; white-only canonical gallery; exact fade-in frame; source-faithful illuminated treatment; source-faithful horizontal open-edge FOV caps; correctly labeled vertical pair support with a two-key preview; v3 recipe migration; regression tests.

**Later, not a v1.1 blocker:** general free-form 2-D connected button matrices; automatic icon selection from telemetry; deployment/hosting; full auto-layout for custom labels; automatic conversion of arbitrary images into clean outline assets; true device-specific multi-page group visualization.

**Implementation constraint:** v1.1 must not modify the existing LIVE runtime plugin or replace the user's current Stream Deck profiles.  The icon builder is a separate artifact.