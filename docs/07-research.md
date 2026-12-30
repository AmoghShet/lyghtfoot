# Research summary

Thirteen research reports sit behind the design so far. The full texts, with sources and a note on how sure each claim is, are in `research/`. Read the list there before deciding that something has not been looked into.

## Movement references (`research/movement-references.md`)

Covers Bloodthief, Mirror's Edge, flow in open maps, movement code and level tools.

- **Bloodthief is short timed courses.** Thirty main levels, the developer's own times mostly 30 to 50 seconds, instant restart, medals and ghost racing. Its movement transfers to an open map; its structure does not.
- **Its sword is a movement tool.** A lock-on air dash to an enemy that leaves you at speed with your resource refilled. Enemies are stepping stones. The most repeated complaint is arenas that make you stop and fight.
- **Speed against fog.** With about 40 m of visibility, a player moving at 13 m/s sees three seconds ahead; at 30 m/s, just over one.
- **Consistency runs both ways.** Dying Light's team made "anything that looked climbable" climbable, and removed side wall-runs from their first game because the city could not support them everywhere.
- **No game publishes its parkour measurements.** Heights, gaps and run lengths have to be found by tuning and then fixed.
- **Practice loops are valued.** Reviewers called Mirror's Edge Catalyst's open city sterile but praised its time trials.
- **Technical:** sweep the player against convex solids at a fixed step; avoid a general physics engine.

## Wall jumps (`research/wall-jumps.md`)

Asked after playtests showed wall jumps were inconsistent and an automatic camera turn was disorienting.

- **No game it found turns the camera for the player** after a wall climb. Mirror's Edge has a turn button; elsewhere players turn with the mouse.
- **Bloodthief** pushes you sideways relative to where you look, and will not fire a wall jump when you face the wall.
- **Titanfall-style code** kicks you off the wall's face plus the direction of your movement keys.
- **Forgiveness that works:** a little reach, a jump pressed early firing on contact, a short grace period after leaving a wall.

## The nine reports behind the sandbox and the controls

Each is one topic, written by a separate research session. Every claim in them is tagged as verified, reported or inferred. One line each on what mattered:

| Report | What it changed |
|---|---|
| `bloodborne-level-design.md` | A city feels big through connection, not size: stacked ground, loops closed by one vertical move, two or three links between districts, barriers made of height alone, light that never marks a route. |
| `parkour-level-design.md` | No studio publishes dimensions, so every size is derived from the player's reach: storeys, lane and street widths, roof gaps by class, a way up every 20 m. |
| `speed-game-levels.md` | A catalogue of twelve set pieces. Fast lines cut across a fold in the obvious route; things one jump apart make a rhythm line; a slope ending in a flat lip turns height into a long jump. |
| `skill-expression-sandbox.md` | Easy and hard versions of the same thing side by side. Also a proposal for how speed should build to a maximum (see [09-open-questions.md](09-open-questions.md)); not built. |
| `interiors-and-doors.md` | Interiors as one line of motion with the exit in view; ceiling and doorway sizes; shafts 2.5 to 3.5 m across as the way up indoors; every door breaks, on a swing only; the blade should cut for the whole slash. |
| `controller-support-web.md` | A controller is invisible to a page until a button is pressed; how to tell makers apart; dead zone and curve shapes; the rule for which device is in use; an iPad bug that kills shoulder buttons in full screen. |
| `mobile-touch-controls.md` | Button sizes and places; let the thumb on Jump keep steering; stick dead zone and following base; what a phone browser allows a page (no full screen on iPhone). |
| `parkour-control-schemes.md` | Movement games put jump on a shoulder so the right thumb stays on the stick; right shoulder here, because slide is held on the left. Restart should ask twice. Which settings matter most. |
| `web-performance.md` | At this size the costs are shading and collision, not triangles; skip the alpha test on opaque surfaces; a collision grid; per-surface lamp lists; what is not worth doing. |

## What towns and walls were really like

Two reports give real sizes and what stood where, so that plain boxes read as a town:

| Report | What is in it |
|---|---|
| `gothic-town-reference.md` | Street, lane, plot, storey, square, canal and bridge sizes with named examples; what filled a market square and crowded a church's flanks; the ten cheapest additions that make rows of boxes read as a Gothic town. |
| `fortification-reference.md` | Curtain walls, wall towers, gatehouses and what leaned against a town wall in peacetime, with sizes; where a person moves through a wall. |

## What was taken from it

- A single wall-jump rule: away from the wall and up, wherever you look.
- Jump presses that wait for the next wall.
- No automatic camera movement.
- The split between running along a wall and running up it is decided by where the player looks.

## What was tried and dropped

- An automatic 180° camera turn after kicking off a faced wall: disorienting.
- Popping upward instead of backward when facing a wall and pushing into it (from Titanfall-style code): it blocked the backward kick the player was pressing for.
