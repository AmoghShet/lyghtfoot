# Research summary

Two research reports sit behind the design so far. The full texts, with sources and a note on how sure each claim is, are in `research/`.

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

## What was taken from it

- A single wall-jump rule: away from the wall and up, wherever you look.
- Jump presses that wait for the next wall.
- No automatic camera movement.
- The split between running along a wall and running up it is decided by where the player looks.

## What was tried and dropped

- An automatic 180° camera turn after kicking off a faced wall: disorienting.
- Popping upward instead of backward when facing a wall and pushing into it (from Titanfall-style code): it blocked the backward kick the player was pressing for.
