# Open questions

Things not yet decided or not yet built.

## Design

- **Building speed by chaining.** Confirmed as wanted on 31 December 2026, but not to be built yet: there are other plans for it. Do not build the speed limit below until asked. The wish is that stringing moves well builds speed up to a maximum. Today three things add speed without limit: each wall kick (+1.9 m/s), each wall-run entry (+1.5) and air strafing. `research/skill-expression-sandbox.md` compares three designs and recommends one, the "body limit": above 9 m/s every push adds less, down to nothing at 18 m/s, while gravity is left alone, so only long slopes take you past 18. A newcomer's run and slide are unchanged. It needs one new constant and removes two (`slideBoostCap`, `wallRunDecay`). Not built: it changes the feel, and the report itself says to measure today's gains and playtest first.
- **Should the nave roof have a second way up?** The east tower now has a door onto it at 17.6 m, reached by a long kick climb.
- **A slide toggle.** Holding slide for long downhill runs is tiring; a toggle performs nothing for the player. Accessibility guidance asks for it.
- **More hidden links between districts.** One was added on 31 December 2026 (the porter's passage; see `10-sandbox.md`). A second, a low hole through the foot of the stack, was built and taken out the same day: it read as a random hole. Each is to be as subtle as the crypt's: not obvious, not gamey. More belong with new districts.
- **The sword.** It breaks doors. What else it does is to be decided; it is not for fighting enemies.
- **An objective.** There is none yet. The city is a sandbox for self-expression and a playground to explore.
- **Practice tools.** Research found players value timed runs, instant restarts and ghosts in games like this. Whether any of that belongs here, given there is to be no pressure, is open.
- **How fast is too fast for the fog.** Faster movement means less time to read what is ahead.
- **A quick-turn button.** Not built. Research says the one game that had it saw little use of it.

## Feel

- **Audio.** There is none. Footsteps, landings and wind would add a great deal to the sense of weight and speed. A breaking door most of all: it has boards, a jolt and a rumble, and no sound.
- **Hands.** There are no arms or hands on screen, so pull-ups are read only through the camera and the sword.
- **Wall-to-wall climb rate.** Kicking between walls climbs quickly. It may be too generous.

## Technical

- **Real devices.** Touch and controller support have been checked with simulated touches and a simulated controller only. Nothing has been tried on a phone or with a real controller.
- **Frame rate on a phone** has not been measured. Add `?stats` to the address to see it.
- **Most of a settings screen** (field of view, comfort switches, button layout) and **rebinding** are not built; look speed and invert are. A controller that does not report the standard layout will have its buttons in the wrong places.
- **On touch, the sword and a held slide share a thumb**, so a swing ends the slide.
- **Sprinting over a ridge loses the slope beyond it.** This is the physics being consistent, but it may read as the game refusing a slide. Worth watching in a playtest.

## From the second pass on the city

- **Is the cathedral roof too easy once the gallery is reached?** From the hoist it is a plain running jump; the hard part is the tower climb before it. Left as it is until it has been played.

Settled on 30 December 2026: barred gates stay; a restart puts back every door, bar and gate; ledges at the height only a fast run-up reaches are built (see `10-sandbox.md`).

Settled on 31 December 2026: jump always means jump. A press in the air by a wall kicks off it, even where holding forward alone would have climbed it; that is not to be made to depend on what is in reach.

- **Are 15 m/s and the cost of sliding through things right?** Both are in `tuning.js` (`ramSpeed`, `ramCost`, `ramCostPerWeight`). The break has no sound; sound is to be done properly later.
- **Should steps be breakable?** Crate stacks and booths are ways up, and they break like everything else. If losing a route to a careless stroke is annoying more than it is interesting, the choice is between an exception and putting things back after a time.
- **Is each place now the right size and fullness?** Streets 1.35 times wider; market large and full; churchyard large and full; foundry and canal at their first size. Each is a line or two in `plan.js` or its builder.
- **Where could a slope for a harder ledge stand and look right?** It needs about 8 m of fall near 45 degrees ending on a flat within 8 m of a wall. Two tries by the stack were taken out for how they looked. Until there is a place for it, 6.05 m is the hardest ledge.
- **What goes on the green?** It is 40 m of grass with a cross and five trees. It could stay open ground or take something that belongs behind a cathedral.
- **Should something replace the hoist's leap?** The gallery no longer reaches the cathedral roof; the towers inside the cathedral still do.
- **The east and west rows against the wall did not get longer than the plan made them.** Wide gaps may now show at the ends of rows; none has been looked for street by street.
