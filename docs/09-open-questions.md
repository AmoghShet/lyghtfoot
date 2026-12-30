# Open questions

Things not yet decided or not yet built.

## Design

- **Building speed by chaining.** The wish is that stringing moves well builds speed up to a maximum. Today three things add speed without limit: each wall kick (+1.9 m/s), each wall-run entry (+1.5) and air strafing. `research/skill-expression-sandbox.md` compares three designs and recommends one, the "body limit": above 9 m/s every push adds less, down to nothing at 18 m/s, while gravity is left alone, so only long slopes take you past 18. A newcomer's run and slide are unchanged. It needs one new constant and removes two (`slideBoostCap`, `wallRunDecay`). Not built: it changes the feel, and the report itself says to measure today's gains and playtest first.
- **Should the nave roof have a second way up?** The east tower now has a door onto it at 17.6 m, reached by a long kick climb.
- **A slide toggle.** Holding slide for long downhill runs is tiring; a toggle performs nothing for the player. Accessibility guidance asks for it.
- **More hidden links between districts.** There is one: the cathedral crypt to the graveyard chapel.
- **The sword.** It breaks doors. What else it does is to be decided; it is not for fighting enemies.
- **An objective.** There is none. The sandbox exists to settle movement and level design first.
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

- **Should what a player opens stay open after a restart?** Restart now puts back every door, bar and gate. A stair opened from the gallery is therefore lost on restart. Keeping it would make the shortcut worth more; resetting it keeps every run the same.
- **Are barred gates wanted at all?** They are the only place where one side of a doorway behaves differently from the other. The alternative the research gives is the one-way drop, which is already how the gallery and the dry well work.
- **Is the cathedral roof now too easy once the gallery is reached?** From the hoist it is a plain running jump. The hard part is the tower climb before it.
- **Hard-band ledges.** The research gives 6.4 to 6.6 m as the ledge height only a fast run-up reaches. Nothing in the city is built at that height yet.

