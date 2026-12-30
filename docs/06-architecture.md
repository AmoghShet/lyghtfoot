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
| `src/main.js` | start-up, the frame loop, pause, door strikes |
| `src/input.js` | keyboard and mouse, touch and controller gathered into one intent per frame; which device is in use |
| `src/gamepad.js` | reading a controller: dead zones, curve, button layout, maker's family |
| `src/prompts.js` | the words for every control on every device |
| `src/tuning.js` | every movement number |
| `src/movement.js` | the player's physics: a state machine over ground, slide, air, wall run, run-up and pull-up |
| `src/collision.js` | sweeping a box through the level and reporting what it hits; solids are filed under 8 m ground cells so a sweep only tests what is near |
| `src/brush.js` | convex solids defined by planes; produces faces to draw and planes to collide with |
| `src/level.js` | the level builder: every solid is drawn and collided from one definition; works out which lamps light each surface; groups surfaces into chunks. `afterSolids()` lets a lantern or a washing line find the wall it hangs on once every solid is in place, and refuse to be built without one |
| `src/lamps.js` | the numbers the level builder and the shader share about lamp light |
| `src/world/kit.js` | parts buildings are made from: walls with openings, floors with holes, stairs, ramps, houses, lamps |
| `src/world/core.js`, `cathedral.js`, `crypt.js`, `west.js`, `east.js`, `perimeter.js` | the districts |
| `src/world/index.js` | puts the districts together; ground, district zones, start point, bounds |
| `src/breakables.js` | doors and loose things as solids a sword stroke removes, with what stood on them |
| `src/debris.js` | the boards and splinters that fly from a broken thing |
| `src/player.js` | the fixed-step loop and the camera |
| `src/touch.js` | on-screen controls |
| `src/sword.js` | the held sword and its swing |
| `src/renderer.js` | low-resolution rendering and the dither pass |
| `src/materials.js` | the world shader: texture, baked shade, lamps read from a table, fog |
| `src/atmosphere.js` | the sky gradient shared by sky and fog, and per-district settings |
| `src/sky.js` | sky dome and distant skyline |
| `src/textures.js` | all textures, drawn in code |
| `src/meshbuilder.js`, `src/meshes.js` | triangle accumulation, and turning it into three.js meshes |
| `src/motes.js` | drifting particles |

## Decisions and why

- **Solids, not a triangle soup.** The level is made of convex solids. A box swept against a convex solid gives an exact hit and an exact surface direction, which wall-running and pull-ups depend on. It also means collision cannot drift from what is drawn.
- **A swept box, not a physics engine.** The player's box is swept along its path each step, so it cannot pass through thin walls at speed. A general physics engine was researched and rejected: larger, and its character controller had an open bug that dropped movement.
- **Fixed physics step.** Movement behaves the same at any frame rate.
- **Physics has no renderer in it.** `movement.js`, `collision.js`, `brush.js`, `level.js`, `doors.js` and everything in `src/world/` run in plain Node, which is how the tests work.
- **Lamp light is worked out when the level is built, per surface.** Each surface carries up to eight lamps: those in front of it, close enough to add anything, and with a clear line to some part of it. Where a lamp sees only part of a surface, the surface is cut along the shadow's edge, down to pieces 1.6 m long. The shader reads lamps from a table, so the number of lamps in a level is unlimited and walls stop light. Doors and lamp fittings do not block light.
- **Input knows devices; the player does not.** `input.js` turns every device into one intent per frame. The player code and the level never see a key or a button.
- **Levels in code.** A level editor was considered. Levels are written in code instead, with helpers for common pieces, because that is how they are being built.
- **Everything drawn in code.** No image or model files to load, which keeps the page small and the look consistent.

## Tests

`npm test` runs five files in Node:

- `test/movement.test.js` drives the physics on small test worlds: each move, the reach limits, no passing through thin walls, slopes, wall-to-wall chains.
- `test/level.test.js` runs scripted routes through the real level, and ten minutes of random input to confirm the player can never get stuck inside geometry or leave the level.

- `test/world.test.js` drives scripted players along the city's routes (doors, stairs, towers, the flue, the canal, rhythm lines) checks that there is ground under every half metre of the city right up to its walls and that whatever can be seen from the street is drawn, and runs 60 minutes of random play from 20 starting points, doors shut and open.
- `test/engine.test.js` covers doors, lamp light through walls and doorways, and the collision grid against a plain scan.
- `test/input.test.js` covers controller reading and that every prompt exists for every device.

A level change that breaks a route fails a test.

## Known limits

- Drawing: about 80 to 260 draw calls a frame, one per texture per 32 m chunk in view, plus lamp halos. Measured at about 2 ms a frame on the development machine. If phones struggle, the next step is one shared texture sheet so each chunk is one draw.
- The city builds in about 170 ms at start-up, lamp light included.
- No audio.
- Frame rate on a real phone has not been measured. `?stats` in the address shows it.
