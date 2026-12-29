# Architecture

A static web page. No build step, no server code, one dependency (three.js, loaded from a CDN by an import map). It deploys to GitHub Pages as it stands.

## How a frame is made

1. **Input** is read from whichever device is in use.
2. **Physics** advances in fixed steps of 1/120 s, as many as the elapsed time needs.
3. **The camera** is placed between the last two physics steps, so motion is smooth at any frame rate, and camera feedback is applied.
4. **Rendering** draws the world, then the sword on top, into a 288-pixel-tall image.
5. **A final pass** reduces the colour depth with dither, and the browser scales the image up with hard pixels.

## Source files

| File | Responsibility |
|---|---|
| `src/main.js` | start-up and the frame loop |
| `src/tuning.js` | every movement number |
| `src/movement.js` | the player's physics: a state machine over ground, slide, air, wall run, run-up and pull-up |
| `src/collision.js` | sweeping a box through the level and reporting what it hits |
| `src/brush.js` | convex solids defined by planes; produces faces to draw and planes to collide with |
| `src/level.js` | the level builder: every solid is drawn and collided from one definition |
| `src/street.js` | the level itself |
| `src/player.js` | input, the fixed-step loop and the camera |
| `src/touch.js` | on-screen controls |
| `src/sword.js` | the held sword and its swing |
| `src/renderer.js` | low-resolution rendering and the dither pass |
| `src/materials.js` | the world shader: texture, baked shade, lamps, fog |
| `src/atmosphere.js` | the sky gradient shared by sky and fog, and per-district settings |
| `src/sky.js` | sky dome and distant skyline |
| `src/textures.js` | all textures, drawn in code |
| `src/meshbuilder.js`, `src/meshes.js` | triangle accumulation, and turning it into three.js meshes |
| `src/motes.js` | drifting particles |

## Decisions and why

- **Solids, not a triangle soup.** The level is made of convex solids. A box swept against a convex solid gives an exact hit and an exact surface direction, which wall-running and pull-ups depend on. It also means collision cannot drift from what is drawn.
- **A swept box, not a physics engine.** The player's box is swept along its path each step, so it cannot pass through thin walls at speed. A general physics engine was researched and rejected: larger, and its character controller had an open bug that dropped movement.
- **Fixed physics step.** Movement behaves the same at any frame rate.
- **Physics has no renderer in it.** `movement.js`, `collision.js`, `brush.js`, `level.js` and `street.js` run in plain Node, which is how the tests work.
- **Levels in code.** A level editor was considered. Levels are written in code instead, with helpers for common pieces, because that is how they are being built.
- **Everything drawn in code.** No image or model files to load, which keeps the page small and the look consistent.

## Tests

`npm test` runs two files in Node:

- `test/movement.test.js` drives the physics on small test worlds: each move, the reach limits, no passing through thin walls, slopes, wall-to-wall chains.
- `test/level.test.js` runs scripted routes through the real level, and ten minutes of random input to confirm the player can never get stuck inside geometry or leave the level.

A level change that breaks a route fails a test.

## Known limits

- Collision checks every solid in the level each sweep. Fine for a few hundred; a larger level needs a spatial index.
- The world is one mesh per texture, so nothing is culled. A larger level needs to be split into chunks.
- At most 16 lamps light the world at once.
- No audio.
