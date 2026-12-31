# Level design

Levels are written in code as solid shapes. Each shape is both drawn and collided with, from one definition, so what looks solid is solid.

## Rules every level follows

These came out of testing routes with scripted players and from playtests.

1. **Every climb is a flush wall.** A top is pulled up onto by running into the wall beneath it. Thin overhanging lips cannot be grabbed reliably: the player slides underneath before their head rises. Nothing on a route asks for that.
2. **Heights respect reach.** 4 m is reachable with a jump and a pull-up; about 6.7 m is the most a run-up adds. See [03-movement.md](03-movement.md).
3. **Wall-run surfaces are flat.** A wall broken up by buttresses reads as not runnable and is not.
4. **Trim does not collide, but a rail holds.** Anything thinner than a step, or overhanging the surface below by a few centimetres, is drawn but not solid, so it cannot snag a moving player: posts, poles, braces, ropes, brackets. Anything drawn as a handrail, a railing or a parapet is solid, because it says it will hold you. Where nothing should hold you (a scaffold), no rail is drawn. A rail under 1.4 m is vaulted, like anything else that height, by pushing square into it.
5. **Boundaries are built, not ruled.** The edge of a level is taller geometry out of reach, never a mechanic switched off.
6. **No guidance.** No colour, marker or light is placed to tell the player where to go.
7. **Districts differ underfoot.** Floor material changes between areas so the player can tell where they are in fog.

Rules added while building the sandbox:

- **Heights come from the player's reach.** Eaves are 5.4, 9 and 12 m; neighbours differ by one storey. Anything meant to be a barrier is more than 6.7 m above the nearest footing, with no wall facing it within 6 m.
- **Lanes meant for climbing are 3 to 4 m wide.**
- **Nothing between 0.35 and 0.45 m high on a running line:** too tall to step over, too low to vault.
- **Every door breaks.** Anything that must stay shut does not look like a door.
- **Loose wood and cloth break too:** benches, tables, pews, crates, barrels, carts, market booths, sacks. Whatever is standing on one comes down with it. Stone, iron, buildings, scaffolds, stairs and fitted joinery do not break. A thing put in a running line can be cut down in stride, or slid through at 15 m/s and over for a price; a thing put as a step can be lost by cutting it.
- **Light does not guide.** Lamps stand mid-block, never at a fork.
- **Doorways are 2 m wide** where the player may arrive at speed; a doorway half-way up a shaft is 3.2 m tall and sits over flush wall.
- **Small wall fittings are drawn only**, like other fine trim.
- **A lamp may not sit inside a solid** unless the solid is part of its own fitting; the level builder refuses it.
- **A wall lantern hangs on a wall that is there.** It is attached to the face really behind it, which may stand forward of or back from where the plan drew it, and the level builder refuses one with no wall. A lamp that hangs is hung under a beam.
- **A washing line is tied to a wall at each end**, found the same way; with only one wall there is no line.
- **Lean-to roofs meet in a valley.** Where two meet at a corner each is carried to the outer corner and cut on the diagonal (`valley()` in `src/world/kit.js`); one never ends in the air over the other.
- **Nothing loose floats.** A barrel, a crate or a sack stands on the ground or squarely on what is under it; a pipe or a beam ends in something.
- **A fault is fixed as a kind, not as a case.** When one is found, the whole map is swept for the same thing and a check is added so it cannot come back.

### Relief

A wall is part of what is played with, so what stands out from it is real or is not drawn as standing out. `src/world/relief.js` holds the rule and the numbers.

- **A ledge is real, and nothing else looks like one.** No picture of a house front draws a string course. Where a storey has a course it is built: a slab 0.2 m thick and 0.6 m deep (a pull-up needs half a metre to stand on), carried on corbels, its top a quarter of a metre under the storey line (3.75 m, 7.75 m, 11.75 m).
- **Why slab and corbels are half a metre.** A ledge is caught by its face. A jump from the street brings the head level with a face that deep and no higher: a thin slab at 3.75 m is never caught, this is, at a run from about 3 to 5 m out. The corbels stand closer together than a body is wide, so they are met as one face and are collided with as one.
- **What a ledge takes away.** The wall under a ledge cannot be run up, and a ledge straight overhead cannot be pulled up onto. A way up a wall goes from side to side: along a ledge into the flank of something taller.
- **One rule, no dice.** A front that looks onto a way 5.5 m wide or wider has a ledge at every storey line below its eaves. A front on a narrower way has none: that is a kick lane and a side-to-side wall run, and its walls are flat and look flat. A house has all of its ledges or none. The backs of the plaza's blocks follow the same rule. Three things are left out by name, each for a stated reason: the east quay's wall row (kept as a run and a kick, as asked), the cloister's west range (a wall to run up; its ledge is in two stretches), and the stack (climbed from inside only).
- **Clear of what is there.** A ledge gives way to a lantern, an oriel, a shed, a neighbour: it is built only along the stretches where nothing stands in its place.
- **A shape made for play shows its cause.** A wall that is low so that it can be run along is a broken wall, with broken courses. A roof edge that is pulled up onto has a stone gutter.
- **Small things break.** Whatever is small, loose and of wood, wicker or cloth can be cut down or slid through. Stone and iron stay.
- **A passage and an inside show how they are made.** Arches, imposts, beams, joists: structure before furniture, all of it above the head of anyone jumping through.
- **One thing is not put in another's way.** A light stands on a floor, at the side of its street, never in a stair or before the mouth of a passage. A window is open right across or is a recess: no buttress, stair, beam or cupboard stands across it. A stair is clear from foot to head. Each of these is a check in `test/world.test.js`, run over every light, window, doorway, stair and passage in the city.

## The first slice

A small test level, about 30 m by 90 m:

- **Timber street.** Half-timbered houses with overhanging upper floors, hex cobbles, lean-to sheds as the first step up.
- **Gatehouse.** A pointed arch through to the plaza, with a walkable top at 11 m.
- **Plaza.** Gothic facades with buttresses below an 8 m ledge and flat walls above, scaffold towers, a pillar monument, a carriage, shrines.
- **Alley.** Brick walls 4 m apart with furnace-lit windows and a bridge across near the mouth: the place for kicking between walls.
- **Cathedral.** Two towers and a steep nave roof. Nothing leads up to the roof; reaching it takes a jump round a tower from the plaza roofs.

Routes confirmed by test:

- street → shed roof → crate → timber roofs
- crate stack → scaffold → plaza ledge → gatehouse top → plaza roofs
- carriage roof → the other scaffold
- alley floor → roof, by wall kicks
- a wall run across the face of the gatehouse, ledge to ledge

## The sandbox

The slice was a proof of concept. It has since grown into a larger sandbox meant to stress-test movement; what was built, and the research behind it, is in [10-sandbox.md](10-sandbox.md). The brief was:

- **Larger.** Enough ground to hold speed for more than a few seconds and to chain moves.
- **Interiors.** Buildings you can go into, mostly the larger ones, with doors the sword breaks open.
- **Dense.** Many routes through the same space at different heights, linked to one another.
- **For every skill level.** A newcomer can get around; a skilled player can do things a newcomer cannot.
- **Same atmosphere.** The fog, palette and districts of the slice carry over.
- **No objective.** It is a sandbox for self-expression and a playground to explore; nothing in it asks to be done.

Set on 31 December 2026:

- **The city as it stands is the floor.** Anything new is at least as well made as what is there now: sized for what it is, furnished, and composed. It is a minimum, not a target.
- **Bloodborne is a main inspiration** for how the city connects and how it feels to find a way through it. What is taken is in `research/bloodborne-level-design.md`: stacked ground, loops closed by one vertical move, places seen before they are reached, links hidden in fog. Nothing of its names, art or layouts.
- **Next, the map grows again:** wider, deeper, and denser. Denser means more routes and more playable space for self-expression, not more objects.
- **More hidden links between districts**, each as quiet as the one there is (the cathedral crypt to the graveyard chapel): found by going and looking, never signposted, never a thing that reads as a game's shortcut.

Its design is recorded in [10-sandbox.md](10-sandbox.md) once the research it rests on is in.
