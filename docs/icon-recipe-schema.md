# SC Smart Deck icon design vocabulary (v2)

## Visual contract

- **Background:** Always solid black `#000000`.  This is never changed by an interior color request.
- **Border:** A thin, single-line rounded-square outline.
- **Thick border:** One complete original frame graphic, including its caution-striped outside edge **and the inner rectangular outline**.  Both elements always take the same border color; they are never separate controls.
- **No border:** No frame around the artwork.
- **Border color:** Recolors the **entire border graphic** as one element.  For thick borders, this includes the caution stripes and the inner rectangular outline.  No independent inner-border setting exists.
- **Interior:** Only the glyph, wordmark and labels.  Never any portion of the border, including its inner outline.  `Green interior` means these marks are green on a black background, **not** a green-filled center panel.
- **Glyph:** The illustrated symbol.
- **Label:** The lettering.
- **Current-state icon:** Represents a telemetry-confirmed condition, such as `GEAR DOWN`.  Never changes optimistically after a press.
- **Action icon:** Represents what the button does, usually when its state is not available.
- **Neutral icon:** Does not assert any state when telemetry is unknown.

## Palette sampled from the supplied icon archive

| Color | RGB hex |
| --- | --- |
| White | `#FFFFFF` |
| Blue | `#009EE2` |
| Green | `#00FE00` |
| Red | `#FE0000` |
| Orange | `#FE7E00` |
| Yellow | `#FEFE00` |
| Purple | `#FE00FE` |

## Shorthand

`[border color] [border style] + [interior color] interior + [artwork / glyph] + [semantic role]`

Example: **"Power toggle, white thick border, green interior, current state"** produces the white/black caution-striped frame and the existing green POWER artwork, on a black center.

## JSON recipe

The builder exports a recipe with these elements:

```json
{
  "format": "SC-SMART-DECK-ICON-RECIPE",
  "version": 1,
  "size": 288,
  "background": "#000000",
  "border": { "style": "thick", "color": "white" },
  "interior": {
    "color": "green",
    "artwork": "power",
    "composition": "original",
    "label": "POWER",
    "labelSize": "auto"
  },
  "role": "current"
}
```

The original artwork variant contains pixel-exact lettering from the user's source PNGs.  Editable lettering is not an exact font match unless the user supplies their own locally installed UAV OSD Sans Mono font.  The builder does **not** redistribute font files.

## Builder scope

The first builder includes a curated set of 15 original PNG artworks plus the ability to load additional PNG icons from the user's full icon collection.  No cloud access is required.  Original border and interior masks are separated by their complete connected artwork shapes rather than rectangular clipping, preventing recolored corner artifacts.  The builder exports 288 × 288 RGB PNGs and shareable JSON recipes.  It is independent of the runtime Stream Deck plugin and does not change installed profiles or button mappings.