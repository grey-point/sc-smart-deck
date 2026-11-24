# SC Smart Deck icon design vocabulary (v1)

## Visual contract

- **Background:** Always solid black `#000000`.  This is never changed by an interior color request.
- **Border:** A thin, single-line rounded-square outline.
- **Thick border:** A wide caution-striped rounded-square frame with black diagonal cutouts.
- **No border:** No frame around the artwork.
- **Border color:** Only changes the drawn border/frame, not the canvas or center artwork.
- **Interior:** Every graphic *inside* the frame, including glyph, wordmark, inner outline and labels.  `Green interior` means these marks are green on a black background, **not** a green-filled center panel.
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

The first builder includes a curated set of 15 original PNG artworks plus the ability to load additional PNG icons from the user's full icon collection.  No cloud access is required.  The builder exports 288 × 288 RGB PNGs and shareable JSON recipes.  It is independent of the runtime Stream Deck plugin and does not change installed profiles or button mappings.