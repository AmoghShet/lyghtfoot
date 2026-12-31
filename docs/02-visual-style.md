# Visual style

The look came from a reference clip of a retro first-person gothic game and was rebuilt from scratch. Everything on screen is drawn in code; there are no image files.

## The look

- **Low resolution.** The scene is rendered 288 pixels tall and scaled up with hard pixels. Edges stair-step and there is no smoothing.
- **Limited colour depth.** Colours are reduced to 32 levels per channel with an ordered dither, like early 3D consoles.
- **Near-monochrome palette.** Desaturated olive, grey-green and bone. Two accents only: crimson (banners, stained glass) and furnace orange (windows in the brick district). Lamps are white-hot.
- **Inked textures.** Low-resolution textures with dark outlines on slabs, blocks and timbers, like an engraving. Masonry joints are a softer grey-green; true black is kept for floor gaps and outlines.
- **Fog lighter than the sky.** This is the signature. Fog takes the colour of the sky in the direction you are looking, pale at the horizon and dark overhead, so distant buildings dissolve without a seam. It is thicker near the ground, so street level glows while rooftops stay as silhouettes.
- **Fog changes by district.** Tint, density and brightness shift between areas: green-grey in the timber street, bone in the plaza, charcoal in the brick alley.
- **Painted sky.** Flat banded clouds, stars, an oversized moon, and rings of distant rooftop silhouettes.
- **Baked light.** Faces are shaded by which way they point. Lamps cast banded pools of light. There are no dynamic shadows.
- **Drifting motes** in the air everywhere.
- **Wide view** that widens further with speed.

## The player's view

- A longsword held diagonally across the view at all times.
- No interface during play except a small readout of speed and position.
- Camera feedback instead of interface: a footfall dip, a lean when wall-running, a dip on landing, a slight tip when pulling up.

## Rules for new art

- Stay inside the palette. A new accent colour needs a reason.
- Colour is never used to tell the player where to go.
- Motifs are original: the banner sigil is an upturned crescent cradling a lozenge with three drops beneath, and the sword has a hooked steel guard. Do not borrow another game's symbols.
- Districts are told apart by floor material as well as fog: hex cobbles, stone slabs, basket-weave brick, planks.
