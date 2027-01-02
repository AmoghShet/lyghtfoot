# Decision log

What was decided, in order, and why. Playtest notes are paraphrased.

## Direction

| Decision | Reason |
|---|---|
| First-person, gothic, exploration-led, in a browser | The starting brief |
| Match the look of a retro reference clip with an original world | A distinct style was decided before any mechanics |
| Movement is the core; physics-driven | Buildable alone in a browser; no body animation needed |
| Pure flow, no pressure system | The movement is the reason to move |
| Fog stays heavy; no guidance of any kind | Knowing the city is the skill; markers would undercut it |
| The map should be large and dense | Layered, interlinked routes, in the manner of Bloodborne |
| The sword stays, but not for fighting | Its first job is breaking doors |
| Levels are written in code | They are being built that way, so no editor is needed |
| The game is called Lyghtfoot | Chosen from a shortlist |

## Playtest rounds

**Round 1, first movement build.** Running looked like shuffling; the jump felt heavy; wall runs were hard to start and felt like sliding; small pieces of geometry snagged; pull-ups were unreadable; kicking off a faced wall left the player looking the wrong way.
*Changes:* longer strides; higher, lighter jump; wall runs start from a jump beside a wall and gained footfalls and lean; overhangs and thin trim stopped snagging; a camera turn was added on wall kicks.

**Round 2.** Footsteps better but still too many; the new pull-up killed momentum; the camera turn was disorienting; wall-to-wall jumps were inconsistent; a steep roof made the character float and jitter.
*Changes:* pull-ups made fast and made to return all speed; camera turn switched off; side-to-side chains fixed (holding forward had been steering each jump back); run-up decided by where the player looks; steep surfaces given a defined behaviour.

**Round 3.** Footsteps now too faint; sense of speed praised. The steep cathedral roof could not be climbed, which made no sense when vertical walls could be.
*Changes:* the in-between surface class was removed entirely, leaving ground and wall; the roof was opened; footsteps brought back with a sharper footfall.

**Round 4.** Head bob slightly too strong and too frequent; the menu text was confusing; a backward wall jump should work while facing the wall, and climbing between walls should not need the camera turned; the easy route to the cathedral roof should go; steep slopes were too fast.
*Changes:* gentler bob; menu rewritten as a list; wall jumps always push away, and presses wait for the next wall; cathedral approach reverted; running speed measured along the ground and reduced with steepness.

**Round 5.** Holding jump to keep hopping should go; the alley should return to its first layout; the game should work on phones; a title was chosen.
*Changes:* every jump is a press; alley restored; touch controls added.

## Things tried and withdrawn

- A "too steep to stand on" surface class, used to keep the player off a roof. Inconsistent with being able to run up walls.
- An automatic camera turn after a wall kick.
- A wall jump that pops upward when facing the wall.
- Hold-to-hop.
- A deck and steps making the cathedral roof easy to reach.
- A long, bare alley in place of the original short one.
- A sprint key: running is always full speed, and speed above that comes from technique.

## The sandbox build (overnight, 30 December 2026)

Made without the designer present; each is easy to reverse.

- **Jump on the right bumper on controllers** (left bumper and the bottom face button also jump). Reason: slide is held on the left trigger, and a jump out of a slide should not need the same finger.
- **Restart takes two presses.** Reason: in a city, an accidental restart throws away where you are.
- **Painted doors removed from the old slice** (timber street ground floors, three plaza bays, the wall at the south end). Reason: doors now break, so anything that looks like a door and does not would be an exception to the rule.
- **A wall run needs 1.2 m of wall ahead to start.** Reason: jumping out of a doorway started a wall run on the jamb and spoiled the jump. Found by a scripted player in the foundry flue.
- **Forward and back count as held only past 30% of a stick.** Reason: a thumb drifting a few pixels would otherwise start or end moves.
- **The sword cuts for the whole visible slash**, not on one frame. Reason: timing forgiven in the same way as the jump buffer; nothing is done for the player.
- **Lowest houses are 5.4 m to the eave, not 6.** Reason: a plain run-up reaches 5.8 m; at 6 m they needed slide speed.
- **The east tower has a door onto the nave roof at 17.6 m.** This is a second way onto the roof, by a long kick climb. The original way (a jump round a tower from the plaza roofs) is untouched. If the roof should have only the one way, remove the doorway.
- **Lamp light is blocked by walls and worked out per surface.** Reason: interiors would otherwise glow through their walls. The look of the old slice is unchanged where lamps were already in the open.
- **The speed model was left alone.** The research proposes one (see open questions). It changes how the game feels, so it waits for a playtest.

## The dressing pass (30 December 2026)

The city expansion was rejected on sight as bland, empty and unlike the first slice. Decisions made in fixing it:

- A space is finished when it is dressed to the first slice's standard, not when its layout and routes work. The standard is written down in `10-sandbox.md` under Dressing.
- Fitted pictures are packed onto shared sheets. This was done so that adding about 45 pictures would not add draw calls; it lowered them.
- Arches are solid. An arched opening is narrower at the top than the square one it replaced. Every scripted route still passes, including both tower climbs.
- Furniture is solid. Benches, tables, tombs, barrels, booths and chimneys are obstacles and platforms like anything else. Two props were moved because they stood on a route's line; no route check was changed.
- The organ is under the south gallery, not on it, so that it does not make the roof beams easier to reach.
- Painted windows that glow are a separate lit picture laid over a dark window, so the stone round them still takes lamp light and fog.

## The second pass on the city (30 December 2026)

Feedback after the dressing pass: the cathedral inside was right, but the rest was still plain, the scale was miniature, roofs were too easy, the wall was a box, a floor flickered, and nothing was reserved for a skilled player. Decisions made in answering it:

- The plaza's 4 m storey and 4 m bay are the module for the whole city. No roof is within a run-up of the street; every way up is an object with its own reason to be there.
- Timber houses jetty on their street front only, so that sheds can stand against their other walls.
- The outer wall stays as the thing that keeps the player in. It is closed at the top by a roofed gallery, which real town walls had, in place of the blank 30 m face.
- The gallery is the high circuit and is reached only by kicking up a wall tower. The reward for reaching it is access: drops onto any roof, a jump onto the cathedral, and the two mural stairs.
- Barred gates are a new rule. The research on Bloodborne's levels advised against doors as far-side shortcuts, because a breakable door breaks from both sides; a gate that is in the way of the stroke answers that without a rule for one object. This is the decision most open to being reversed.
- Restarting still puts back every door, bar and gate.
- Flying buttresses were left off the cathedral. A flyer that can be run up would make the roof easy.
- The first flight of scaffold on the cathedral's north-east aisle reaches the aisle roof, which could already be reached from a gallery window. It does not reach the nave roof.
- A check for surfaces lying in one plane was added after a tower floor flickered against the ground. It found 105 such places; the city now has none that can be seen.
- The town research recommends true-size doors, windows and storeys as the cue that stops boxes reading as models. The city keeps the plaza's larger scale instead, because that scale is the one that was approved by eye; the research's other findings (skyline, street-edge band, wear, occupied squares) were built.
- House-building code moved out of `kit.js` into `houses.js`, so that houses can use props.

## Answers on the second pass (30 December 2026)

- Barred gates are kept.
- What a player opens does not survive a restart.
- Whether the cathedral roof is too easy from the gallery is left until it has been played.
- Ledges at 6.5 m, which only a run-up at about 15 m/s reaches, were asked for and built. Each stands beside a slower, stepped way to the same place.

## Fog and a scripted playtest (30 December 2026)

Asked for: fog changes that are subtle, not sudden; a playtest, and rough routes smoothed without it showing.

- **Fog.** The air used to switch the moment the player crossed a district's edge and settle in about a second. Out of doors it is now the average of the districts within 13 m, so it drifts over a street's length. Enclosed places keep their own air, and a doorway is crossed over about two and a half seconds. The district colours themselves are unchanged.
- **How it was playtested.** Not by hand. Scripts mapped every open-air standing surface and tried the crossings between neighbours; ran every designed route 60 times with misjudged positions, off aim and late jumps; measured which jump points and speeds work at each wall; and scanned the streets for low edges.
- **The 6.5 m ledges were out of reach in practice** (they need 15.5 m/s; a slide gives 12.5 m/s). Lowered to 6.05 m, which a run-up straight out of a slide reaches and a plain run-up does not. This changes a height the user asked for; the reason and the numbers are in `10-sandbox.md`.
- **The guardroom's roof got a firing step** along the wall, because at the new height the walk above was 7 cm out of reach from a standstill.
- **Dead stops removed.** Sacks, cellar gratings and the cross's steps were a few centimetres too tall to step over and too low to vault.
- **The chapel roof had no way up.** A knight's tomb now stands against its west wall.
- **The flight up the north wall is 2 m wide**, was 1.5 m: it was easy to run off its open side.
- Left alone: the well in front of the market shed (it works as a hop); the offsets between house fronts; everything in the first slice.
- What scripts cannot judge: kick climbs and the chandelier line under sloppy input, and how any of it feels.

## One ledge harder than a slide run-up (30 December 2026)

Asked for: one, after the playtest showed flat streets cannot ask for more than 6.05 m.

- **Where.** The 30 m brick tower at the end of the alley, a solid block in the first slice, is now the foundry's stack: hollow above 6.5 m, a hoist door on the yard side, stairs to an open top. Its faces toward the plaza and the alley are unchanged. The reward is the highest place in the city, reached no other way.
- **The speed source is a coal chute in the foundry yard**, not a sloping street: 45 degrees, 8 m of fall, from a staging the barges' coal is craned onto. A coal heap was moved north to clear its foot.
- **Measured before it was built.** A test rig (floor, ramp, wall) gave the speed at the foot for each angle and length. 30 degrees never gets there; 45 degrees by 8 m gives 16.5 to 17.5 m/s. Speed survives the corner onto the flat.
- **The first version was wrong.** With the staging behind the chute, the natural entry (a full-speed slide over the lip) flew the whole length of the chute and gained nothing, while slower entries worked. The staging was moved beside the chute's head so that the only way in is onto the slope.
- **The chute was moved 2 m further out** after a test showed a slide and a leap from the staging landing in the doorway.
- **Two things the player has to find out**, left as they are because they are the game's rules everywhere: crouch held from a standstill does not slide, and a jump on the slope counts only the level part of the speed.
- The fog at the top of the stack is the walls' clear air.
- An expert may find other ways to the door (the foundry roof is 10 m up and 9 m away). None was looked for.

## Room to run, a roof for the chute, stairs as stairs (30 December 2026)

From playing it: the chute "feels a little random"; some stairs "feel lobbed on"; and everything is "too cluttered... we built it to one scale and then increased the heights without actually increasing the map size".

- **The quarters were scaled up in plan by 1.35**, not thinned and not re-laid by hand. A straight scale cannot pull two joined things apart, so every row, yard and street keeps its shape. The first slice and the cathedral were left exactly as built. `GROWTH` is one number.
- **Considered and not done:** widening streets one at a time (the rows round the market form closed rings, so each cut needs surgery); moving each block away from the centre by its own middle (things standing against walls drift off them); only removing things (it does not answer the cause given).
- **Furniture keeps its size.** Every prop puts itself at the scaled spot and builds at its own size; a wall scales its line and thickness but not its doors; a house is rebuilt at the new size.
- **Consequences accepted:** a 40 m green behind the cathedral, dressed simply; two tunnels re-routed; the hoist leap to the cathedral roof lost; the sacristy's long approach lost.
- **The coal chute is gone.** In its place the house north of the stack has a catslide roof down to a flat-roofed coal hole, and the stack's door faces it. Same physics, nothing built for the purpose.
- **Stairs are drawn as built:** true risers, stringers and rails in timber, slabs and parapets in stone, landings in long climbs.
- **Less in the streets:** fewer booths, gratings, casks and tombs.
- The tests keep their coordinates in the plan as first drawn and read the world through `test/planview.js`.

## Each place its own size (30 December 2026, after playing the grown city)

From playing it: the market "very empty... four measly little tables"; the foundry "way too big", "an eyesore", "way too close to the cathedral"; the ramp "ugly", and "right next to the cathedral was the graveyard, and that makes more sense"; the graveyard's scope liked but "like 4 graves"; "the canal is way too wide"; and "you either make everything too small or you're making everything too big... there should be some areas which are crammed and there should be some areas which are satisfying".

- **One factor for everything was the mistake**, and thinning the market and the graveyard at the same time made it worse: those are the two places that should be full.
- **Frames per place.** The canal is drawn at its own width and the foundry at its own size; the quarters keep 1.35 for their streets.
- **Market:** kept large, filled with stalls.
- **Churchyard:** rebuilt along the cathedral's east side, with rows of graves.
- **Foundry:** its own size, drawn back behind a row of houses.
- **The ramp is gone**, and with it the ledge that needed it. The stack is entered from the roof beside it. A harder ledge is not built until there is a place for its slope that looks right; what was learned is in `10-sandbox.md`.
- One house was removed (the northern one on Back Lane) to let the churchyard reach the cathedral's side.

## Breaking things (30 December 2026)

Asked for: objects that break, "because if a door can be broken, so can be a bench", so that a well-timed stroke clears an obstacle and keeps momentum; and for the break to have "real oomph".

- **The rule:** loose things of wood or cloth break; stone, iron, structures and fitted joinery do not. It holds everywhere, the first slice included.
- **Crates and booths that are steps break like any others.** Making those unbreakable would be an exception to the rule. A restart puts them back.
- **The plaza's carriage does not break:** it is a coach, not a handcart.
- **A stroke reaches a box in front of the swordsman**, not a line from the eye: a bench is as easy to cut as a door, and looking down is not needed.
- **One stroke breaks everything it reaches.**
- **Sound.** The game had none. A break without a sound has no weight, so there is now one sound, synthesised. It has not been heard by anyone: it was checked only for running without error.
- **No pause on impact.** A freeze frame is the usual way to give a hit weight, and it would cost the momentum this is meant to save.

## After testing the breaking (30 December 2026)

- **The sound is removed**, on request: it was bad. Sound waits until it is done properly.
- **The stroke is more forgiving.** The blade cuts from 10% to 62% of the swing (it was 30% to 52%), the swing reaches the cut sooner, the reach is 2.8 m and 1 m to either side (it was 2.6 m and 0.9 m), and a press late in a swing is kept. Measured with a bench: out of a slide the swing can now be started with the bench 0.8 m to 6 m ahead, where it was 1.8 m to 5.4 m.
- **Very high speed breaks things by itself, at a cost**, as asked. The threshold is 15 m/s: above anything a run or a slide gives. The cost is 8% of speed plus 6% per unit of weight.

## A sense of speed (30 December 2026)

Asked for: "some sense of speed slightly": a few speed lines at the ends of the screen, and slight streaks on the particles.

- **Both begin above a run** (9.5 m/s), so a sprint looks as it did and a slide shows a hint.
- **Speed lines follow the look, not the travel:** they show only for speed toward where the player is looking, so falling or strafing draws none.
- **Streaks are added to the motes, not swapped for them:** a mote standing still is still a dot.
- Both are in the picture before it is dithered, so they are part of the look and not laid over it.

## After playing it again (31 December 2026)

- **Holes.** Three kinds, all fixed. The arches under the north and south wall walk had no floor: the street's ground stopped at the wall's face and the recess behind it was 1.75 m of nothing. The culvert's mouth through the canal wall had no sides and no sill. And the top of a wall under a window (a sill) was left undrawn wherever the wall's own top was. The old check dropped probes only from above the roofs, which the walk hid; there are now two checks, one for ground from street level right up to the walls and one that whatever can be seen from the street is drawn.
- **Speed breaks things only in a slide**, as asked. On foot or in the air a thing in the way stays in the way.
- **The speed lines are removed**, as asked. **The streaks on the motes** begin at 13 m/s (it was 9.5), are less than half as long and half as bright, and run from each mote back toward the eye; they first ran the other way, as the trail of where the mote had been, and that read as going the wrong way.
- **Open timber stairs are carried**: posts and braces under the flights, posts under landings, brackets under the foundry's walkway, a row of posts up the middle of the stack.
- **The wall walk has its parapet all the way round**, in the gatehouse's size and rhythm. Asked for as "most of the wall": the gaps are the towers, the head of the north flight, the guardroom roof and the two plaza ledges. The last two are ways up; a merlon at either put the walk out of reach and failed the route's check, so they are open the way a parapet opens at a stair.
- **Jump always means jump.** A second press of jump on the way to a wall kicks off it, even where holding forward alone would have climbed (at a 3.2 m shed: on top with forward alone, 3 m back on the ground with the press). Making the press give way to a climb in reach was proposed and turned down: there are places where a kick is wanted with a ledge in reach, and one key should mean one thing. Climbing is forward, without jump.
- **Streaks begin at 12 m/s**, as asked, so the top of a slide shows a hint. They come in on a square root: a straight ramp from 12 would draw one pixel at a slide's 12.5 m/s.

## What the city is for (31 December 2026)

Asked what was missing for level design, the answers were:

- **Purpose:** a sandbox for self-expression, a playground to explore. No objective yet.
- **Standard:** the city as it stands, a few rough edges aside, is the minimum for anything new: a floor, not a ceiling. It looks good as it is.
- **Speed:** chaining moves should build speed. The proposal on file is the "body limit" in `research/skill-expression-sandbox.md`; not built.
- **Hidden links between districts:** more of them, as subtle as the one there is; not obvious or gamey.
- **Bloodborne is a main inspiration.** The report on how its city connects was already written; no new research was started.

## Hidden links, and what comes next (31 December 2026)

- **No speed limit yet.** Proposed as the next step and turned down: there are other plans for speed.
- **Two hidden links built**, each a real thing with ordinary ends. The porter's passage runs from a door in the side of the gate to a door at the back of the watch's recess in the west quarter's south lane. The ash hole goes through the foot of the stack, from the old alley's dead end to the yard behind, and takes a slide or a crouch. A third, between the market and the cloister, was looked at and left: the two are already open to each other through archways and the refectory.
- **How a passage is cut:** `carve()` in `src/world/kit.js` takes a box and a hollow and leaves the solids around it.
- **The task after this is to grow the map:** in breadth, in depth, and in density of routes and playable space, not of objects.
- **The ash hole was taken out** the same day, on request: a low hole through the foot of the stack read as a random hole in a wall. The alley is a dead end again and the stack is as it was. The porter's passage stays.
- **Streaks made more visible**, as asked: half as long again and about half as bright again as the faint version, which puts them between it and the first one.

## A pass for finish (31 December 2026)

Asked for "a proper level of polish throughout": a roof joined wrongly, a hole in a floor under the church, lights and barrels floating, a washing line tied to nothing. Each was treated as a kind of fault: the map was swept for it, every case fixed, and a check added.

- **Roofs.** The cloister walk's four lean-to roofs, and the wall gallery's at its four corners, were separate tilted slabs, so at each corner one ended in the air above the other. They now meet in a valley. The market's north booths stood 0.9 m into the shop roofs behind them and were moved clear.
- **The hole under the church** was the mouth where the well's passage enters the crypt: 0.4 m of wall thickness with no floor in it.
- **Lights.** A lantern now finds the wall behind it when the level is built, and the build stops if there is none. That caught a lantern on the foundry's doors, one in a foundry window, two in the cathedral towers' belfry openings and one above a shed; two on house fronts hung half a metre off walls that the plan had set back. Hung lamps in the refectory and the store were between beams and are now under them.
- **Loose things.** A barrel stood 1.4 m up on nothing, a pile of sacks hung half off the pile under it, and the pipe across the canal touched neither bank; it now runs between two stone housings.
- **Washing lines** are tied to the walls really on either side. One by the canal had a wall on one side only and is gone.
- Not faults: carts and the carriage stand on wheels that are drawn, chandeliers and the hoist's crate hang on ropes, the drying rails stand on drawn posts.

## Rails that hold, and a slide that is asked for (31 December 2026)

- **What is drawn as a rail is solid.** The handrails of timber stairs were drawn only, so a runner went through them and off the side; the churchyard's iron railings were pictures over a low wall. Both are solid now. Scaffolds had a rail drawn between their poles that held nothing; it is gone, because a scaffold holds nobody in and a solid rail there would put each stage a metre further out of reach. A handrail is 0.95 m, inside the height that is vaulted, so pushing square into one still goes over it.
- **A slide starts on a press.** Holding slide and tapping jump at each landing chained hops with no timing and took the slide's boost every 1.5 s. Now a slide starts only on a press of slide made within 0.2 s; held from longer ago it starts nothing and the runner lands in a crouch, at 3.5 m/s. Measured over 5 s on the flat: holding slide and tapping jump a moment after each landing ends at 6 m/s, slower than running; pressing slide before each landing and jump out of each slide holds 13 m/s.

## Three corrections (31 December 2026)

- **The slide rule above was wrong and is replaced.** It added a 0.2 s window that nobody asked for: slide pressed early in a jump and held, which is how slide-hops are done, started nothing, so the technique broke; and holding slide while hopping still kept speed. What was asked for was only that slide cannot be held down for ever. The rule now: one press, one slide. Pressed at any time in the air it starts the slide on landing, with its boost, as it always did. The press is spent by jumping out of the slide. Slide still held after that starts nothing, and that landing is cut to a crouch's 3.5 m/s at once, so a perfectly timed jump carries nothing on. Measured over 6 s on the flat: holding slide and jumping at every landing gives one slide and then 3.5 m/s; letting go and pressing again in each jump gives eight slides and never under 13 m/s.
- **One wall could be scaled without end.** Running up a wall and kicking off it are each allowed once per wall, and the game knows a wall by where its face lies. That place was measured along the probe that found the wall, not square to the wall, so a wall met at a slant came out up to 0.4 m from where it was and was taken for a new one each time. A script alternating run-up and kick reached 73 m on one flat wall in 12 s. Measured square to the wall, the most that mashing jump at any angle gains over a run-up is one kick: 4.1 m against 3.6 m. Kick climbs between two walls are unchanged.
- **The head of the stack is dressed.** It was a box with a flat rim. It now has a stone course stepping out under the parapet, merlons the size of the city wall's, and a turret at each corner standing out on its own corbel under a pointed slate cap. The deck is as it was.

## The walls where the game begins (31 December 2026)

The city wall had been given its gallery, its courses and its merlons everywhere except round the timber street, where the game starts: three plain boxes 26 m high. That was a miss, found by the player and not by any check. They are now built with the rest of the wall (`barbican()` in `src/world/perimeter.js`) and their galleries join the south curtain's, with the roofs meeting in a hip at each side of the gatehouse and in a valley at the two far corners. Two 26 m stubs beside the cathedral's front, which the same sweep found, have a course and a small gabled roof.

A check now fails if any mass 20 m or taller ends in a bare flat top. Run against the old walls it lists exactly those five.

Looked at and left: the first slice's plaza blocks have flat slate roofs that are run on; houses with flat roofs already have an eaves course.

## A slide pressed in the air is felt at once (31 December 2026)

Asked for: a jump with slide pressed felt floaty, and then speed appeared on landing; the way down should begin when the button is pressed, by a little.

- **Slide pressed in the air pulls down by 2.5 m/s**, once per time off the ground. From the top of a jump that brings the landing forward by a tenth of a second.
- **Found while measuring it:** the speed gained on landing into a slide is the fall's downward speed turned along the ground, and it was only carried when the last step of the fall happened to end within 4 cm of the ground without touching it. Jumping from a run on level ground it always did; onto ground a few centimetres lower, two landings in five got nothing. Any change to the fall, this pull included, would have made the gain a matter of luck. The fall is now carried on every landing into a slide. On level ground nothing changes: a chain of slide-hops gives 15.8, 16.7, 17.5, 18.2, 18.8 m/s before and after.
- **A side effect to know:** the pull adds to the fall, so it adds a little to the slide: about 0.4 m/s per hop pressed at the top of the jump, about 2 m/s pressed just before landing.

- **The water gate's grate was in the way.** Hung from the wall's underside down to 1.4 m below the quay, it left 2.1 m over the canal bed where there had been 3 m, and a jump from the barge beside it hit it. The wall's underside over the canal is now 0.3 m above the quay and the grate hangs from there to 0.5 m below it: 0.8 m of it shows and the way under is 3 m again. A check holds it there.

- **A second pair of eyes on the city (31 December 2026).** An independent reviewer walked the whole city (26 pictures, the code, the research) and ranked every place by how believable it is; I ranked it too. Both put the foundry yard and the green last, and the cathedral's inside and the house rows first. The reviewer scored the city outside the first slice at about 5.5 out of 10.
- **Three faults it found, all fixed.** A shed and a line of drain flags were left standing among the graves, from before the foundry was moved: the shed is gone and the drain runs in the lane north of the foundry. An oriel window sat inside the old wall: moved. The old wall, joined to the foundry at full height, had become a walk-up from the foundry's outside stair to its roof (10 tries in 22 by script): the tall wall now ends broken 6 m short of the foundry and a 2.4 m yard wall closes the gap (0 in 22). One hard way up is left, a wall run out of the foundry's upper door, a jump and a pull-up on the wall's end.
- **The cloister had shop fronts.** Its four ranges were raised as town houses: 13 shop arches, 14 yard gates and 5 trade signs on a monastery. A house can now be raised with `shops: false`, which draws a window bay for a shop and a slit for a gate and hangs no sign. Only the cloister uses it.
- **Not taken from the review:** piers in the canal bed under the bridges and the old wall (the bed is a route, and its clearance was just restored); a tall wall shutting the foundry yard off from Back Lane (it would close an 18 m open side to one arch); a dwarf wall round the cloister garth; merlons turned to face out.
- **The ledge catch.** A hopper presses jump for the landing they expect. Coming up short of a ledge, that press was in the air: it waited half a second for a wall and fired as a kick 0.5 m from the face, before the pull-up (0.3 m) had its turn. Scripted at 12 m/s on ledges 0.75 to 1.5 m, every near miss with a press was kicked back (0 of 18 caught). Now, head on (within 15 degrees, the player's number), closing at 6 m/s or more, a ledge the fall would come up short of is caught from 0.7 m, and the press is made from its top (18 of 18). A hop that clears the ledge still lands on it. From the side, not pushing forward, or with the top out of reach, a press kicks as before. This reverses, for the head-on case only, the earlier decision that a press always kicks: the player asked for it after describing the hop rhythm.
- **Two things found on the way.** A catch from further out, judged on the fall as it stands, took a standing jump over a merlon for a miss (the jump was still gathering speed) and broke a first-slice route: so the catch needs 6 m/s of closing speed. And the sight check refused a look that landed within 4 mm of the top edge of a flight's hidden ramp: its tolerance is now the width of a look.

- **The two least believable places, furnished.** The foundry yard was 1,600 m2 of cobbles with two coal heaps: it now holds what a bell foundry keeps outside (see `docs/10-sandbox.md`), with a low wall and cart gate on Back Lane. The wall is 1.2 m, inside the vault's range, where the review asked for 3.6 m: a tall one would have shut an open side. The green is now the old burial ground behind the choir. Nothing that was a route was moved: the crate stacks and the timber keep their outlines, the heaps their slopes, and the middle of the yard is empty.
- **The next places down the list.** The drying ground is the laundresses' ground (the review proposed a tan yard, which needs hides that are not drawn; the rails already carry washing). The north lane has the cloister's kitchen garden. Cloister Street has benches at the refectory door. The churchyard's path reaches the chapel door and the east gate, and the chapel has a bellcote. Half of the walled-up doorways under the wall's arches are woodpiles. Everything added is a step high or against a wall: no fence was put across either end of the drying ground and no wall round the garden, as the review asked, because each would stand across a run.
- **Left for later, from the review:** the cathedral's north end (its 17 m shoulders are a way round the roofs, so cutting them down is a route change); the churchyard's west and north walls; buttresses on the chapel (standable ones would be a new easy way onto its roof); furniture in the corner towers; the pipe over the canal; flat roofs and sheds; arch shoulders under the bridges.

- **The pipe over the canal is gone (31 December 2026).** It reached from quay to quay 0.3 m above them, with a stone housing on each quay: in the way of a run along either quay, of a wall run on either quay wall and of a jump out of the bed, and it read as placed there for no reason. The same complaint as the grate hung too low under the old wall. A route outranks a believable thing that stands across it. `test/world.test.js` now refuses anything that reaches from one quay to the other except the two bridges and the old wall.
- **Where you are is shown beside the speed:** `x`, `y` (height of the feet) and `z` in the city's metres, so that a place can be named and gone to.
- **Small things in the way break (31 December 2026).** The rule, from play: whatever is small, loose and made of wood, wicker or cloth can be cut down, or slid through at ramming speed, so that it is a choice and not only an obstacle. Stone and iron stay: graves, mooring posts, troughs, pig iron. Swept across the map: the laundresses' baskets and tubs, the garden's basket, the woodpiles under the wall and at the foundry, and every shop's counter (now a board on two legs) were solid and unbreakable, and now break. A solid remembers what it is made of (`brush.tex`), and `test/world.test.js` refuses any loose wooden thing that is not breakable.
- **The low stretch of the old wall is broken, not cut level.** It plays as it did (a top to run along at about 2.4 m, 2.1 to 3.3 in steps no higher than a stride), but a flat top said "made for the level"; ragged courses rising to the tall wall's broken end say it was pulled down for its stone.
- **Relief is real, and placed by what a space is for (31 December 2026).** From play: the first slice's walls have ledges to grab, and the expanded quarters were boxes with pictures of ledges on them. The cause was the house builder, so the fix is there: a house says which of its faces are open, and a last pass (`src/world/relief.js`) builds a ledge on a share of the fronts that face a way wider than 5.5 m, measured against what actually stands opposite, clear of lanterns and of anything in its place. Narrow lanes stay flat on purpose: they are kicked up and run along from side to side.
- **What a ledge has to be, measured.** A slab 0.25 m thick at 3.75 m is never caught from the street; 0.5 m thick it is, because the catch is by the face and a jump brings the head only that high. A ledge straight overhead cannot be taken at all, and the wall under one cannot be run up. Hence: ledges 0.5 m thick, none stacked close over another, and ways up that go sideways into the flank of something taller. The cloister's west range keeps bare stretches between its ledges so that it can still be run up.
- **The cathedral's north end is the most built out,** because it is the one great wall with open ground in front and nothing run along it: buttresses of two heights, ledges, a gallery, piers and corner turrets, six pulls to the shoulder at 17 m. This also answers the review's complaint about that wall without cutting its shoulders down. A check climbs it on both sides.
- **Not done on purpose:** overhanging eaves on the store (they would stop the run-up that reaches its roof; it has a flush stone gutter instead); buttresses on the cloister's west range (they would cut its wall runs into short lengths); anything on the east quay's house fronts or in the narrow lane west of the market.
- **Passages and the market hall** were bare boxes. The three ways through the plaza blocks are arched, with imposts, joists and a lantern; the hall has its frame. Structure, not furniture, and nothing on the floor.
- **Trade signs hang further out** (0.7 to 1.55 m) so that they clear a ledge.
- **The air slide comes down faster.** Asked for twice: at 9 to 15 m/s the way down felt slow next to the speed the slide then gave. The press now pulls 4 m/s at once (was 2.5) and, while held, gravity pulls one and a half times as hard. The fall has always been carried into the slide, so this also gives more speed out of every such landing (19 m/s from a running jump, was 17). That follows from the rule already there and was not asked for by itself; the two numbers are `slideDive` and `slideFall`.
- **A painted course was a promise of a ledge.** Every bay picture drew a string course; ledges were built at the first storey only, on six fronts in ten by dice, with some switched off by hand. The storey above showed a course and had none, and a house in a ledged row had none at all. Now no picture draws a course, a front on a wide way has a ledge at every storey line and a front on a narrow way has none, and a check refuses a front with a ledge at one line and not at the next.
- **A ledge is a slab on corbels.** The half-metre block read as a beam stuck on a wall, and thicker still under the painted band. The plaza's ledge reads as built because piers stand under it. The face still has to be half a metre for the catch, so the slab is thin and corbels make up the rest, closer together than a body is wide: one face to whoever meets it.
- **Gallery windows open onto the buttress heads.** They had been cut over two buttresses that stood 1.3 m above the sill, so the window was two-thirds stone. Those two buttresses now stop at the sill; the aisle roof is a jump and a pull-up from there, scripted at all four.
- **One loop for both aisles put a candle stand in the east aisle's stair.** Found by asking of every such thing in the city whether it stands in something else's way, with a check for each kind. The same sweep found and fixed: a lamp post in a shed's corner on the east quay; a lamp post before the mouth of the west way into the market; lamp posts down the middle of both Back Lanes and the south street; a barrel on the first steps of the store's stair; a refectory window behind its gallery stair; a foundry door half behind a furnace; a foundry window with the girder through it; a confessional across an aisle window; the west tower's west belfry opening, which had the turret's roof against it; sacks in the wall towers' doorways.
- **The two ways into the market under their bridging rooms** were bare boxes. Each has a beam across each mouth on corbels, wall plates, joists and a lantern.
- **A jump and a slide from a run gives 15 m/s, not 19.** Asked for: 9 to 18 at once was too much, and three hops reached 22 with no skill in them; 14 or 15 was named, with the gain kept. Two things made the 19, and neither was meant. The slide's push, sized to take a run from 9 to 12.5, was multiplying the fall as well (by 1.39 at a run, and by more the slower the run). And the faster way down asked for last time was paid out again as slide speed. Now the push goes to the run alone, and the fall is counted as what the height gives under plain gravity. The way down is untouched: it feels as it did. What else moves, all of it from the same two causes: pressing just before landing no longer gives more than pressing at the top; a 6 m drop at a run gives 20 m/s where it gave 30 (about 25 before the slide key pulled down at all); on the flat 22 m/s takes seven hops where it took three. No share or cap was added: there is no number to tune here, only the push (`slideBoost`) and the jump.
- **Speed is built by rhythm: a jump pressed before landing keeps the fall.** After the last change the chain levelled off at 20 to 24 m/s and the big speeds were out of reach without a slope. It was not a cap. The fall was turned along the ground by the slide's first step, so a jump already waiting left before that step and got nothing (13 m/s for ever), and the only jump that gained was one pressed just after landing, which then paid friction for the wait: 0.15 s late levels off near 20, a tenth late in the mid twenties. The best-timed press got the worst result. The fall is now turned at the landing. Chosen over a steady slide friction (which would change every fast slide) and over leaving the big speeds to walls and roofs. Pressed before each landing: 22 m/s at the fifth hop, 30 at the twelfth, 40 past the twentieth, no ceiling; the build before last did 30 in eight. Late presses behave as they did. Known and accepted for now: jump pressed over and over always counts as early, as it already did for plain hops; near a wall it also kicks. If it climbs too fast, the lever is the share of the fall a hop keeps, not a cap.
- **A long chain is worth more than a short one.** Asked for: the first hop was right, but past it each hop gave less until it felt like a plateau at 18 or 19, "punished for nailing a bunch of moves together"; it should be the opposite. Cause: a fall turned along the ground keeps its size, so the same fall adds about 32 divided by the speed: 2 m/s at 15, 1 at 30. Now, above the speed of a slide from a run, the fall counts for more the faster the run (`landingRise`, 0.8: at 0 it is the bare turn, at 0.5 every hop adds the same, above that each adds more). Nothing at or below 12.5 m/s changes, so the first hop and a drop taken at a run are as they were. Chosen at 0.8 because that is where the gain rises hop on hop even with the jump pressed 0.15 s after landing, which is what the plateaus reported so far match (inferred, not observed). What else moves: a drop taken at speed gains by the same rule, and strongly (6 m at 20 m/s gives 30, not 25). Not done, and asked about instead: the slide's friction still charges more for the same wait the faster the run.
- **The map grows as a ring, with a castle to the north.** Asked for: twice the ground, then more; new ground on every side and not two; one logic for the water (all of it gone); nothing living modelled; a castle larger than the cathedral. Built as a blockout first: 364 masses, walkable and bounded, none dressed, so that routes and frame rate can be judged before any of it is finished.
- **The old wall was not cut down.** The drawings said its curtain would come down to the parapet. On reading it, the wall is a walk, a curtain, a roofed gallery, towers and stairs, all of it built and checked; cutting it would have removed the high circuit. It stands whole and gates go through it. Their places moved from the drawings to where the wall and the houses inside it leave room: north at x -13, east at z -130, west at z -10.
- **What the fog has hidden is not drawn** (`src/culling.js`). Draw calls had risen from 65-240 to 340-730 with the blockout in. A chunk is now drawn only while part of it is nearer than the distance at which the thinnest fog has covered all but a hundredth: 308 where it was 542 at the start, 75 where it was 729 on the keep. The fog's numbers live in one place (`FOG` in `atmosphere.js`) for the shader and the culling both. Not done: leaving out what a wall hides. That needs to know what can be seen from where, and is the next lever if dressing the ring costs too much.
- **The ring and the castle built (2 January 2027).** Asked for: the whole map built properly, not blocked out. Each of the four sides and the castle was built as its own file with its own checks; the moat, the outer wall, the gates and the links between them were built first, so that every part had fixed edges to build to. Nothing is left marked as a blockout.
- **The mills' race is sunk, and the moat runs out through it.** As first built the race lay at street level with a rack at one end and a sluice at the other, and nothing could have fed it: the moat's water stood four metres lower. It is now as deep as the moat and joined to it by a channel, so that the water has one way through the town from the aqueduct to the sluice. The rack hangs part-raised for the same reason and by the same rule as the grate at the canal's foot.
- **Every third mooring post on the moat is a lamp post.** The ring street had no light of its own for most of its length (48 of 116 places along it were more than 22 m from a lamp). One rule along the bank, with a post at each bridge end and each cut corner, brought that to 2.
- **A vault does not take a top it can only just touch.** A timber stack in the foundry yard stood 1.401 m: a vault lifts the feet 1.4 m and the collision skin is a millimetre, so the runner was set down inside it and the game stopped. A top closer under the lifted feet than the skin is now out of a vault's reach; a jump takes it as before.
- **Walls that face each other at a slant are a kick lane.** At a right-angled corner a climber gains about 7.5 m; where two walls meet at 135 degrees, 60 m in ten seconds, because a kick off one carries into the other and a different wall may be climbed again. That is the rule the tower shafts and the lanes are built on, not a fault in it, so it stays. The castle, whose eight-sided towers make such corners against the edge of the world, carries a timber gallery jettied 4 m over every one of them; a check climbs them.
- **The leap from the keep is very fast.** Landed in a slide on the inner gate's ramp it gives about 60 m/s, by the landing rule as it stands. Left as it is; roofing the ramp would bring it to about 27.
- **The new ground was audited before it was played (2 January 2027).** Asked for: go through it twice and three times, and make sure it meets at least the old map's standard. What that found is in `docs/10-sandbox.md`; the decisions it forced follow.
- **The outer wall's gallery became a closed stage.** It had been built as the old wall's is: open to the town under a roof. Climbers reached it from the aqueduct and from the granary's ridge with one run-up and one pull-up, and from its roof walked off the world. A roof that can be stood on at the world's edge cannot be made safe by a parapet (a run-up and a pull-up reach 7 m), so the wall is now sheer to eaves at 34 m, which nothing beside it comes within 1.8 m of reaching. It is drawn closed, with loops, because it is closed.
- **The old wall's outer face is built out, in squares.** It was a blank rectangle 730 m round, the thing said of the first city wall. Feet under its towers, its loops and its courses answer that. A foot with slanted sides would have looked better and would have been a kick climb from the moat to the wall's top, so they are square.
- **Standing up is checked against the whole body.** The game's test for a body against a solid is exact for a move but not for a shape: beside an edge sharper than a right angle, a crouched body can rise past each face in turn while the standing body counts as inside both. It now stays down there. This is the second stop of the game found by random play in one day; both were in what happens when the body changes shape or place without a move.
- **A fair ground is not an empty square.** The Horse Fair had six rails on 1,900 m2. It has pens, booths, wagons and its standards now, with the two ways across it left clear.

