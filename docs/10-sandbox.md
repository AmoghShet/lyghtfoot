# The sandbox

The first slice has grown into a walled city about 150 m by 110 m, with the old slice at its centre. There is still no objective. It exists to test whether the movement holds up across a dense, connected place, and whether the same streets give a newcomer something to do and an expert something to chase.

This document records what was built and why. The reasoning draws on the nine research reports in `research/` (summarised in [07-research.md](07-research.md)).

## What the research said, and what was done with it

| Finding | Source | In the build |
|---|---|---|
| Size everything from the player's own reach, not from real buildings. Up to 4.0 m anyone can climb; up to about 5.8 m needs a run-up; 6.2 m needs slide speed; above 6.7 m is a barrier. | parkour level design, skill expression | Eaves are 5.4, 9 and 12 m. Neighbours differ by one storey. Sheds 3 m high stand beside the low houses. |
| Lanes 3 to 4 m wide are ways up (kicking wall to wall). At 5 m a kick gains almost nothing. | parkour level design, interiors | Tanner's Lane, the lanes into the market, the old alley and every hollow shaft are 3 to 4 m. |
| A way up at least every 20 m of street. | parkour level design | Low houses, sheds, lanes and stairs are spread so that one is always in sight through the fog. |
| A city feels big through how it connects: stacked ground, loops that close with one vertical move, two or three links between districts, one hidden link. | Bloodborne | Four planes (crypt and canal floor, street, roofs and galleries, high places). Three passages out of the plaza. The wall walk is one loop round everything. A tunnel joins the cathedral crypt to the graveyard chapel unseen. |
| Never use a gap as a barrier, only height. | Bloodborne | The edge of the map is a 30 m curtain wall beyond the wall walk. |
| Light must not guide. Place it by district, never at a fork. | Bloodborne | Lamps stand mid-block; lit windows are scattered at random. |
| Interiors work as one line of motion with the exit in view, tall enough to jump in, with openings sized for a body that cannot slip round a corner. | interiors | Halls, not rooms: nave, refectory, foundry, store, chapel. Every one has exits on two levels. Ordinary doors are 2 m wide. |
| A doorway half-way up a shaft is the natural rest. | interiors | Tower and flue doorways sit over flush wall, 3.2 m tall. |
| Every door breaks. Anything that stays shut should not look like a door. | interiors | Painted doors were removed from the old slice. |
| Fast lines cut across a fold in the obvious route; set pieces are chainable features, not ramps. | speed-game levels | See the set pieces below. |
| Things spaced exactly one running jump apart make a rhythm line. | speed-game levels | Chandeliers in the nave; booths in the market. A running jump is 7.4 m. |
| Nothing between 0.35 and 0.45 m high on a running line: too tall to step, too low to vault. | interiors | Tombs are 0.3, 0.75 or 1.2 m. |
| One space serves all skill levels when easy and hard versions of the same thing stand side by side. | skill expression | Shed beside low house beside tall house; stairs beside shaft; bridge beside wall run beside jump. |

## Layout

Coordinates are metres; north is -z. The player starts in the timber street, south of the gate.

```
        north wall walk (y 11)
   +------------------------------------------------------------+
   | cloister   |  north lane   | graveyard, chapel      | c |r |
   | refectory  |---------------|                        | a |o |
   | drying     |   CATHEDRAL   |------------------------| n |w |
   | ground     |               | foundry + flue         | a |  |
   |------------|---------------|------------------------| l |  |
 w | market sq. | P L A Z A     | foundry yard           |   |  | e
 a | and hall,  | (old slice)   | alley (old)            |   |  | a
 l | house rows |               | stores                 |   |  | s
 k +------------+--- gatehouse -+------------------------+---+--+ t
        south wall walk          timber street (start) runs south
```

- **Core** (`src/world/core.js`): the first slice, unchanged apart from three passages cut through the plaza blocks (west at z -20..-16, east at z -8..-4 and z -36..-32).
- **Cathedral** (`cathedral.js`): now a real building. See below.
- **West quarter** (`west.js`): market square and hall, rows of houses with lanes and passages, the cloister and its refectory, a drying ground.
- **East quarter** (`east.js`): foundry and yard, stores, the canal, a row along the east wall, graveyard and chapel.
- **Crypt** (`crypt.js`): under the north half of the nave, reached by a stair in the west aisle, with a tunnel east to a stair inside the graveyard chapel. Nothing above ground shows that the two buildings are joined. The ceiling is 3 m: room to run and slide, not to jump.
- **City wall** (`perimeter.js`): a walk 4 m wide at the height of the gatehouse top, all the way round, with a stair tower in each corner. Outside it, a curtain 30 m high.

## Buildings you can enter

| Building | Ways in | What is inside |
|---|---|---|
| Cathedral | double doors (break), two side doors (break), aisle windows, tower doorways | nave, aisles, galleries at 5.6 m with stairs, a gallery across the south end, roof beams at 12.6 m, a passage inside the front wall, chandeliers, two hollow towers |
| Refectory | door on Cloister Street (break), arch from the cloister walk, windows | long tables, a gallery with a stair, beams at 6 m |
| Foundry | double doors from the yard (break), north door (break), walkway door from the outside stair, high windows, the flue | a walkway round the walls at 5 m, a girder, furnace tops, vats, the flue |
| Store | double doors from the yard (break), south door (break), hoist door, window | a loft over half of it, crates |
| Chapel | door (break), four windows | benches, beams |
| Corner towers | open doorways | stairs to the wall walk |
| Crypt | stair in the cathedral's west aisle; stair in the chapel | pillars, tombs, the tunnel between the two |
| The stack | a door onto the 16 m roof beside it, and no other | flights of stairs to an open top at 28.9 m, the highest place to stand in the city, inside a parapet of merlons between four capped corner turrets |

## Ways up, by difficulty

- **Anyone:** stairs (corner towers, cathedral aisles, foundry inside and out, refectory, store); sheds and crates; a jump and a pull-up onto anything up to 4 m above your feet.
- **With a run-up:** a shed and then the 8 m roof behind it; the market's arcade terrace (5.4 m); each stage of a scaffold; the tomb against the chapel and then the chapel roof; the piers under the cathedral's south gallery. No roof is within a run-up of the street itself.
- **With kicks:** both cathedral towers; the foundry flue; the wall towers; the alley, up to the plaza roofs and the door of the stack.
- **Out of a slide:** the sacristy, the guardroom and the store roof (6.05 m, see below).
- **With speed:** roof gaps wider than 7.4 m; the slide off the market hall onto the arcade terrace.

## Set pieces

Each is a place where a harder move pays, with an easier way beside it.

| Where | Easy | Hard |
|---|---|---|
| Nave | walk the floor | from the south gallery, one jump onto each of four chandeliers in rhythm |
| Nave roof beams | reached only through a tower | cross the nave 12.6 m up on beams 0.6 m wide |
| East tower | climb to the gallery or the passage and stop | carry on to the door onto the nave roof at 17.6 m |
| West tower | same | the belfry window at 26 m, then a jump down onto the plaza roofs |
| Market booths | climb one | run the line of four, a jump on each landing |
| Market hall roof | run over it | from the ridge, run down the east slope, slide, jump from the lip: 15 m/s and a 13 m jump onto the roofs across the square |
| Canal | bridges, water stairs | the wall run across on the old wall; a jump from a barge and a slide under its grate (3 m clear); a slide jump clear across |
| Foundry flue | out at the roof door (10 m) | on to the rim at 24 m |
| Drying ground | walk between the rails | run the rails, or slide under them |
| Wall walk | walk it | a lap at speed |

Two things learned from the scripted players that a person will have to find out:

- Sprinting over a ridge throws you clear of the slope beyond, and no speed is gained. Run down from the ridge, then slide.
- Carrying on up a shaft from a doorway needs a run-up through the doorway, to reach the far wall while still rising.

## Relief (31 December 2026)

Asked for after a walk through the city with coordinates: the expanded quarters were boxes with pictures on them. The rules are in `docs/04-level-design.md`; this is where they were applied.

| Where (x, z) | What is built out | What it gives |
|---|---|---|
| Every house front on a way 5.5 m wide or wider, and the backs of the plaza's blocks | A ledge on corbels at every storey line below the eaves: 3.75 m, 7.75 m, 11.75 m | A line above the street at each storey; the lowest is reached at a run, the upper ones from a roof across the way or beside them |
| Back Lane west (-21, -60) | Ledges on every house of the row and on the block backs opposite | Both sides of the lane at two and three heights |
| Drying ground (-84, -100) | Ledges on the wall row; on the cloister's west range in two stretches, the wall between left to run up | Lines over the washing rails |
| Narrow lane (-87, -55) and the east quay (86, -70) | Nothing: left flat | Kicks from wall to wall, wall runs side to side |
| Cathedral's north end (0, -97) | Buttresses of two heights with feet, ledges, a gallery under the rose, piers, corner turrets | Six pulls from the green to the roof's shoulder at 17 m, on either side of the rose |
| Store (55, -19) | The roof stands on the inside of the walls; the wall top is a stone gutter | A flat edge to pull up onto, with nothing overhanging the run-up |
| Old wall's low stretch (65, -55) | Broken courses, 2.1 to 3.3 m, rising to the tall wall's broken end | The same run along its top; it reads as pulled down, not cut level |
| Passages through the plaza blocks (11, -6), (11, -34), (-11, -18) | Three arches with imposts and piers, joists, a lantern, a walled-up door | The same clear floor; a made place |
| Market hall (-52, -34) | Bases and caps to the pillars, braces, king posts, purlins, hung lanterns | Nothing in the way; a framed roof overhead |

## Dressing

The first build of the city had layout and routes and little else: tiled stone boxes, flat-topped openings, empty rooms. It did not look like the same world as the first slice. This section records what a finished space needs, and what the city now has.

**The standard, taken from the first slice**

- Wall faces are composed from fitted pictures, one per bay per storey, at 32 pixels to the metre. Nothing is a plain repeating texture where a person would look at it.
- Every opening has a pointed arch. The arch is real: stepped solid blocks fill the corners of the square opening, and the carved stone is drawn over them on both faces.
- Every building uses more than one material: timber ceilings and floors, cloth, glass, iron, as well as stone or brick.
- A room's furniture says what the room is for, and shows use: stores, washing, carts, benches missing from a row.
- Furniture is ordinary solids. Only what is too fine to touch (ropes, posts, hanging cloth, mouldings a hand's width deep) is drawn without one.
- Dressing must not quietly change how hard a route is. The organ stands under the south gallery, not on it, because a top to stand on above about 6.8 m there would put the wall passage windows in reach and halve the tower climb.

**How it is built**

- `src/art/`: the pictures (house fronts, interiors, props) and the drawing helpers they share.
- `src/atlas.js`: every fitted picture is packed onto three shared sheets (plain, see-through, glowing), so a view is drawn in fewer calls than before however many pictures it uses.
- `src/world/kit.js`: `wall()` openings take `arch: true`; `house()` composes each open face from bay pictures, lights a share of the windows, hangs trade signs over shops, and adds eaves and chimneys; `picture()` and `lay()` place pictures on walls and floors.
- `src/world/props.js`: benches, tables, bookcases, tombs, altars, barrels, sacks, carts, market booths, wells, trees, gravestones, washing, railings, mooring posts, anvils, banners, carpet.

**What each place has**

| Place | Dressing |
|---|---|
| Cathedral | Arched arcades, galleries, windows and doors; pier bases, capitals and shafts; chequered floor, crimson runner, grave slabs; timber ceilings; benches (some gone); pulpit with stair; choir screen with a loft; stalls; altar, cloth and painted altarpiece; font; organ; tombs with effigies; confessional; bookcases; tapestries; banners; bells and ropes in the towers |
| Crypt | Effigies on the chests, recesses of skulls in the walls and along the tunnel |
| Market | Booths with cloth roofs and wares, trestle tables with wares, well, carts, barrels, sacks, banners on the hall |
| Lanes and rows | House fronts by kind (stone, dark stone, brick, timber over stone), lit windows, trade signs, chimneys, washing across the lanes |
| Cloister | Grass, paths, well, a bare tree, benches, grave slabs in the walk wall, washing on the drying rails |
| Refectory | Tables, benches and wares, high table on a step, wall painting, hearth, tapestries, barrels, books on the gallery |
| Foundry and yard | A bell mould on the casting floor and a finished bell on a sledge; flues up through the roof; bellows; pig iron; sand moulds; quench trough; brick piers; tool racks, anvils, bench, barrels, coal bin, chains; carts, crane rope and hook |
| The yard itself | Against the foundry's front: pig iron, a quench trough, a finished bell on its sledge, split wood. Coal in bunkers (boards across the heaps' ends). A drain from the doors to the canal. Slag tipped against the old wall. Crates in stacks, timber on bearers. Goods landed at the crane. A horse trough inside the gate. A 1.2 m wall on Back Lane with a cart gate between piers: low enough to vault. The middle is left to the carts |
| The green | The old burial ground: a low wall and gate on the lane, the cross on a paved square, grave slabs level with the grass near the choir, two chest tombs |
| Drying ground | The laundresses' ground: a stone trough and pump against the cloister, tubs, baskets, nine of the fifteen rails hung |
| North lane | The cloister's kitchen garden along the north range: six beds edged with boards, a step high; bean poles; water butts |
| Cloister Street | Stone benches against the refectory, either side of its door |
| Churchyard and chapel | The path goes round the chapel to its door and out by the east gate; a bellcote on the gable over the door, a cross on the other |
| Sheds | Slate roofs |
| Under the wall's arches | Every eighth bay holds split wood where there was a walled-up doorway: six of those are left, not twelve |
| Brick faces | The store has a plinth, piers and tie-beam plates. The foundry's front has a plinth, piers, a stone course and a stone head over its doors. The stack has bays up its foot and stone courses |
| Store | Shelving down the walls, tie beams and posts, a weighing table, sack piles, barrels, crates on the loft, hoist rope |
| Canal | Barges with cabins and cargo, mooring posts |
| Graveyard and chapel | Grass, railings, slabs and effigies, headstones, bare trees; benches, altar, wall slabs, banners |
| City wall | Arched tower doorways, watch fires and stores on the walk, banners and buttresses on the north wall |

**Still plain:** the foundry and store interiors are dim and thinner than the rest; the inner faces of the city wall are long runs of bare stone; the south-east and south-west corners.

## Scale, ways up, the wall and the hidden ways (second pass)

The first dressed build was still wrong in four ways: it was too small, its roofs were too easy, its wall was a blank box, and nothing in it was reserved for a player who is good. This section records what replaced it.

**Scale**

- The whole city uses the plaza's module: a storey is 4 m and a bay 4 m wide, drawn at 32 pixels to the metre (bay pictures are 128 px square). Timber storeys are 3.2 m, as in the timber street, and stand on a 4 m stone ground floor.
- Stone and brick houses stand 8, 12 or 16 m to the eaves. Timber houses stand 7.2, 10.4 or 13.6 m and jetty out 0.45 m over the street on their front.
- A 2 m doorway is 3.6 m to the point of its arch; tower doorways are 3.2 to 3.4 m.
- Brick and dark stone houses with a ridge have stepped gables, which are stairs from eave to ridge.

**Ways up**

A run-up reaches 4.9 m standing, 5.8 m running and 6.7 m at most, so no roof can be reached from the street. Each way up is something that stands there for its own reason:

| Step | Height | Where | Leads to |
|---|---|---|---|
| Lean-to shed | 3.2 m | Against two-storey houses with a flush wall, never under a jetty | 8 m and 7.2 m roofs by a run-up |
| Yard wall with an archway | 3.6 m | Closing the gaps in the market's north and south rows | The low roofs either side |
| Market arcade terrace | 5.4 m | East side of the square | A running start reaches it; the market hall's roof throws a jumper onto it |
| Scaffold in stages | 4.4, 8.4, 12.4 m | On the 16 m house on the square, and on one by the canal | The highest house roofs, one pull-up at a time |
| Cloister walk roofs | 3.2 to 4.4 m | Round the cloister | The 8 m ranges |
| Oriel | top at 7.6 m | On the taller stone houses | A perch under a 12 m roof, for whoever can get onto it |
| Lower wall walk | 11 m | Round the whole city | Down onto every roof in the rows against the wall |

From an 8 m roof a 12 m one is a run-up away, and a 16 m one from that.

**Ledges a run-up reaches only out of a slide**

A run-up gets a hand to 5.85 m at a run. A slide entered from a run lifts the player to 12.5 m/s, and a run-up that leaves the ground at that speed gets a hand to 6.2 m. Three ledges stand at 6.05 m, between the two. Each is beside a slower stepped way to the same place:

| Ledge | Height | The approach | The slow way beside it | What it leads to |
|---|---|---|---|---|
| The sacristy, a lean-to in the first bay of the cathedral's west aisle | 6.05 m | Across the lane beside the cathedral, about 5 m of run (since the plan grew, Cloister Street meets the cathedral further north) | The booth against it (3.2 m), then a pull-up | The west aisle roof, a pull-up above |
| The guardroom, in the corner where the south lane ends at the gatehouse | 6.05 m | The south lane ends at its wall | The shed beside it (3.2 m), then a pull-up | The lower wall walk, by a run-up from the firing step on its roof |
| The store's roof | foothold at 6.03 m | The foundry yard | The crates stacked against its north wall | The store roof and the roofs beyond |

The move is: sprint at the wall, crouch, jump. It works started anywhere from 2 m to 5 m out, with up to 0.15 s between the crouch and the jump; a slide loses speed quickly, so a longer one falls short.

These ledges were first built at 6.5 m, which needs 15.5 m/s at take-off. Playtesting by script showed nothing on those streets gives that speed: a slide tops out at 12.5 m/s, and air-strafing gains nothing in a lane 6 m wide. They were lowered to what the slide gives.

A pull-up needs somewhere to stand half a metre in from the edge. On a pitched roof that is higher than the eaves, so the store's eaves are at 5.7 m to put the foothold at 6.03 m. The chapel's eaves are at 6 m, which puts its roof out of reach from the grass; the knight's tomb against its west wall (1.2 m) is the step.

**The stack**

The brick tower that closes the alley is 30 m high. It is solid to 16 m, the height of the roof beside it, and hollow above. Its one door opens onto that roof, which is reached the way the plaza roofs always were: up the alley by kicks, or across from the gatehouse. Three flights inside go to an open top at 28.9 m inside a parapet. Nothing in the city is higher to stand on.

**A ledge harder than a slide run-up: not built**

A ledge above 6.05 m needs 15.5 m/s at the jump, and the only way to that speed is about 8 m of fall down a slope near 45 degrees, ending on a flat within 8 m of the wall. Two were built for the stack and both were taken out:

- a coal chute on trestles in the foundry yard: it worked, and looked like a thing built for one move;
- a catslide roof from the house north of the stack down to a flat-roofed coal hole: it worked better (a slide started 12 m up the roof arrived at 17 to 19 m/s and the jump could be made almost anywhere on the flat), and was a large ramp beside the cathedral.

What the tests found is kept here for when it is tried again: the jump must be made on the flat, not on the slope; crouch held from a standstill creeps and does not slide; a slope that turns upward at its foot must not be built, because a jump adds its height to any upward speed.

**Nothing a hair too tall**

A runner steps over anything up to 0.35 m and vaults anything from 0.45 m to 1.4 m in a fifth of a second, keeping their speed. Anything between 0.35 m and 0.45 m stops them dead. Nothing in the street is in that band: sacks are 0.34 m each, cellar gratings rise to 0.35 m, the steps of the cross behind the choir are 0.35 m. `test/world.test.js` scans the whole city for it.

**The wall**

| Part | What it is |
|---|---|
| Lower walk | 11 m up, 4 m wide, open to the city behind a parapet of merlons: a metre wide, a metre apart, 0.8 m high, the same as the gatehouse's, all the way round. There are none where a tower stands on the edge, at the head of the north flight, over the guardroom roof, or where the plaza's two ledges run into the gatehouse: those are ways up, and a merlon there puts the walk out of reach. Where a lane runs under the walk (north and south) it stands on deep arches with a flagged floor; the recesses hold stores, a watch hut and a walled-up postern. Reached by the corner tower stairs and by an open flight up the north wall from the lane behind the cathedral. |
| Curtain | 22 m. Masonry with its scaffold holes showing; raised at some later date, in paler stone, from 15 m. |
| Gallery | A roofed walk along the top of the curtain, closed to the outside by its own wall. One circuit of the city at 22 m. Nothing easy leads to it. |
| Walls round the timber street | The three walls that close the street where the game begins are city wall like the rest: the same stone, the same seam at 15 m, the same gallery along the top. Their galleries join the south curtain's on either side of the gatehouse, so the high circuit goes all the way round. (They were plain 26 m boxes until 31 December 2026.) |
| Wall towers (4) | Astride the walk and the curtain. The lower walk passes through under two arches; above them the tower is one shaft, 3.4 by 3.2 m, climbed by kicking from wall to wall up to the gallery floor. |
| Turrets (8) | Small towers on the curtain only, which the gallery passes through. |
| Mural stairs (2) | A flight inside the thickness of the curtain, from the lower walk to the gallery. Shut at the foot by an iron gate barred on the inside. |
| Hoist | A timber stage run out from the north gallery, in line with the cathedral. A running jump from its end lands on the cathedral roof. |

The outer wall is still what keeps the player in the city. The research on real walls (`research/fortification-reference.md`) found no real parapet this player could not get over, and gives a roofed walk as one of three real ways to close a wall top; that is the one used.

**What only skill reaches**

- The gallery, by a wall tower. From it every roof against the wall can be dropped onto. (The hoist on the north gallery used to be one jump from the cathedral roof. Since the plan grew, the wall is over 40 m from the cathedral and that jump is gone.)
- The top of the stack, through its door on the plaza roofs.
- Cutting the bar of a mural stair's gate from the inside. After that the stair is open from the lower walk, and the gallery, the drops and the jump to the cathedral are a walk away until the game is restarted.

**Hidden ways**

| Way | From | To | Notes |
|---|---|---|---|
| Crypt and tunnel | Cathedral west aisle | Burial chapel | As before |
| Culvert | Canal bed, west wall | Up through the foundry floor | The foundry's drain |
| Dry well | The well in the cloister | Cathedral crypt | Down only: the shaft is 4.3 m and cannot be jumped out of |
| Porter's passage | A door in the west side of the gate | A door at the back of the watch's recess under the south walk, in the west quarter | 17 m inside the thickness of the gatehouse and the wall, 1.4 m wide. The two ends are 15 m apart and about 50 m by street. Both doors break like any other (`src/world/porter.js`) |

**Streets, from the town research**

`research/gothic-town-reference.md` gives three things plain rows lack: an irregular steep skyline, a cluttered band at the foot of the walls, and squares with something standing in them. What was built from it:

| Finding | In the city |
|---|---|
| Irregular skyline and building line | Roofs pitched at about 44 degrees (were 33); some houses turned gable-on to the lane; fronts set 0.2 to 0.4 m forward of or behind their neighbours |
| Hatch stacks | A loft hatch and a hoist beam in every gable that faces a street |
| Wear follows water | Streaks under sills and string courses, soot over brick windows, a walled-up window on some fronts |
| The street-edge band | Shop bays have a counter out under a lean-to roof; walled-up doorways keep their steps; cellar lights have a sloping iron grating; casks stand by gates. All solid |
| An occupied square | The market hall and booths were already there; a market cross stands at the square's corner |
| The cathedral's flanks | Pinnacles on every buttress that is not a step to the aisle roof; traders' booths in the two bays of the west aisle that have no window |

The research also says to keep doors, windows and storeys at their real sizes (doors under 2 m, storeys of 2.6 to 3.7 m). That was not followed: the plaza's 4 m storey is the scale that was asked for.

**Rules added**

- A gate is a solid that a sword cannot break. It is held by a wooden bar on its far side; the bar is a door like any other. From the near side the gate is in the way of the stroke, so the bar cannot be reached. This uses the rule doors already had: a stroke does not pass through something solid.
- Two surfaces must never be drawn in the same plane over the same spot (they flicker). `test/surfaces.test.js` checks the whole city for it.

## The plan, grown, and then judged place by place

The quarters west and east of the middle were first drawn at the size the streets had before buildings were made taller. Streets were 4 to 6 m wide against the plaza's 16 m and the first street's 7 m.

They are now drawn 1.35 times larger in plan (`GROWTH` in `src/world/plan.js`), measured from where each quarter meets the middle and from the south wall. The first slice, the cathedral and the stack do not move.

That one factor was right for streets and wrong for several of the things in them. Each place now has the size and the fullness that kind of place has:

| Place | What the growth did | What it is now |
|---|---|---|
| Streets and lanes | 4 to 6 m became 5.5 to 8 m | Kept |
| Market square | Grew by a third and was left with four tables in it | Kept at the larger size and filled: twenty tables in four rows under the hall, two more in the open, ten booths round the sides, carts and casks. Aisles of 2.5 to 5 m between them |
| Churchyard | Grew, moved away from the cathedral, and was thinned to 15 graves | Runs down the cathedral's east side again, from the north lane to an arm beside the cathedral lane. About 240 graves in rows 3 m apart, paths from two gates to the chapel |
| Foundry | Grew to 32 m by 35 m and stood beside the cathedral | Its own size again, 24 m by 26 m, drawn from its south-east corner, so it stands 25 m from the cathedral behind a row of houses and a lane |
| Canal | 10 m became 13.5 m | 10 m, with its east bank where the quarter puts it |
| Green behind the cathedral | New ground, 40 m of grass | Kept: the one large open space |
| The lean-to ramp by the stack | Built for a slide | Taken out |

How it is done: everything outside the middle is described in the plan it was first drawn in and lands in the world through a frame (`plan.js`). The quarters have one frame; the canal and the foundry have their own. Doors, windows, furniture, graves, scaffolds, the well and the flue keep their size in any frame; a house is rebuilt at its new size with more window bays, not stretched.

What followed from the growth and still holds:

- **The tunnels turn.** The crypt's tunnel to the chapel and the well's passage to the crypt each gained a leg. The foundry's culvert is longer, to reach the canal's bank.
- **The hoist's leap is gone.** The north gallery is too far from the cathedral roof.
- **Cloister Street no longer runs at the sacristy.** The sacristy is run at across the lane.

The tests still describe the city in the plan as first drawn. `test/planview.js` says where a point of that plan is now.

## Breaking things

The sword breaks doors, and anything loose and made of wood or cloth: benches, tables, pews, crates, barrels, handcarts, market booths, sacks. There are 227 wooden things and 42 piles of sacks in the city, and 15 doors.

- **What a stroke reaches** is a box, not a line: 2.8 m ahead of the swordsman, 1 m to either side, from below the feet to above the head, whichever way they are looking up or down. Everything breakable in it breaks, nearest first, unless something solid stands between.
- **The blade cuts for about a fifth of a second**, starting almost as soon as the swing does, so a thing can be cut down in stride and no speed is lost. At a run the swing can be started with the thing anywhere from 0.4 m to 4.8 m ahead; out of a slide, from 0.8 m to 6 m. A press in the second half of a swing starts another when it ends. Left alone, a low thing is vaulted, which costs a moment.
- **Sliding at 15 m/s and over, things break without a stroke.** Whoever slides that fast goes through a breakable thing in their way, and it costs them between an eighth and a sixth of their speed, more for a bigger thing. Only a slide does it, not a run or a jump. A slide from a run gives 12.5 m/s, so it takes a slope or a drop, and after one or two things the speed is below 15 again. Cutting the thing down first costs nothing.
- **What stands on a broken thing comes down with it:** a crate on a crate, a cask on casks.
- **What does not break:** stone, iron, buildings, scaffolds, sheds, stairs, bookcases, the fittings of the cathedral, the black carriage in the plaza.
- **A step can be lost.** Crate stacks and booth roofs are ways up. Cut one and it is gone until a restart, which puts everything back.
- **How a break lands:** boards and splinters burst outward and along the stroke, carried by the runner's own speed, fall, bounce once and lie for a moment; the view kicks and shudders; a controller rumbles. Bigger things land harder. There is no sound yet.
- Broken things are hidden inside the meshes they were already part of, so having 284 breakable things costs no draw calls.

## Stairs

Stairs are walked on as one smooth incline, so that nothing catches a foot. They are drawn as they would be built (`stairs()` and `flights()` in `src/world/kit.js`):

- Risers are 0.19 m, or as near as divides the climb evenly.
- **A timber flight** is treads between two stringers, open underneath, with a handrail on posts down any side that has no wall. Where there is floor beneath it, the stringer on each open side stands on braced posts no more than 2.4 m apart. The rail is solid: it keeps a runner who drifts toward the open side on the stair. Posts and braces are drawn only, like the poles of a scaffold.
- **What hangs off a wall is carried:** the landings of the foundry's stairs stand on posts, its walkway on brackets off the walls, and the flights in the stack hang on a row of posts up the middle.
- **A stone flight** is steps on a raking slab, or solid blocks down to the ground, with a low parapet down any open side. The parapet is solid.
- **A long climb** is several flights with a landing between each. The flight up the north wall is three, with a parapet.
- The winding stairs in the corner towers have a parapet round the well.

Left as single long flights: the two stairs inside the thickness of the city wall, which are roofed to the slope of the one flight.

## Atmosphere

Each part of the city has its own fog colour, thickness and ambient light (`src/air.js`), in the way the green of the timber street gives way to the warm stone of the plaza.

Out of doors the air at any spot is the average of the districts within 13 m of it, so one district's air drifts into the next over about 26 m and there is no line to cross. An enclosed place (the nave, the halls, the forge, the crypt, the alley) keeps its own air from wall to wall, and the change at its door is spread over about two and a half seconds instead. A test fails if any step of a metre out of doors changes the fog's colour by more than 8 parts in 100; the largest is under 7.

| Zone | Where | Air |
|---|---|---|
| timber | The first street | Green damp |
| plaza | The plaza | Warm bone |
| alley | The alley | Soot |
| market | The market square | Lamplit amber |
| lanes | The lanes and rows west of the plaza | Sour yellow-green |
| cloister | The cloister | Pale cold teal |
| close | The lanes round the cathedral | Dusk rose |
| grave | The graveyard | Cold blue, thick |
| yard | The foundry yard and east lanes | Forge smoke |
| canal | The canal and its quays | Green water murk |
| heights | The wall walk, gallery and towers | Clear cold air |
| nave, hall, forge, crypt | Interiors and under ground | Dim and warm, or dim and grey |

 Lamps are now unlimited in number, and walls and floors block their light, so a lit room no longer glows through to the street and a doorway throws a patch of light outside. Some house windows are lit.

## How it is checked

`npm test` builds the whole city and:

- drives scripted players along the old routes and the new ones (doors, stairs, chandelier line, both towers, the flue, the canal, a corner tower, the market hall jump, a run-up onto a low roof);
- checks there is ground under every half metre of the city, from above the roofs and again from street level right up to the walls (which is what finds a floor missing under an arch);
- checks that no mass 20 m or taller ends in a bare flat top: each has a roof, a gallery or a parapet on it;
- looks out in 110 directions from each of 2,076 places at street level, and checks that whatever solid a look lands on has a drawn face there;
- does the same under ground, from every place in every crypt, tunnel and passage, where a look downward that lands on nothing is a hole in the floor;
- checks that wherever two lean-to roofs overlap or touch, their tops are at one height;
- checks that every light has something to hang from or stand on, and that every loose thing rests on something (carts stand on their drawn wheels; one crate hangs on the hoist's rope);
- checks that the fog never changes colour abruptly between neighbouring metres out of doors;
- checks that nothing in the street is too tall to step over yet too low to vault;
- makes each run-up out of a slide with real inputs (sprint, crouch, jump), and checks the same ledges are out of reach at a run;
- walks from the roof beside the stack through its door and up the stair inside to the top;
- runs at a bench, once vaulting it and once cutting it down in stride, and checks the second costs no speed; slides into it at 17.6 m/s and checks it breaks and costs speed, and at 12.5 m/s and checks it does not, and that the same speed on foot or in the air breaks nothing; checks that what stands on a broken thing comes down, that a restart puts things back, and that stone does not break;
- runs 75 minutes of random play from 25 starting points, with everything standing and with every door and breakable thing broken, failing if anyone leaves the city or is held fast.

None of this replaces playing it. Nothing here has been felt by a person yet.

## Outside the old wall: the ring and the castle (built, 2 January 2027)

The old wall stands whole, with its walk, curtain, gallery, towers and stairs. Outside it, on every side (`src/world/ring.js`, one file per part in `src/world/ring/`):

| Band | Width | What it is |
|---|---|---|
| Moat | 14 m | Dry, bed 4 m down, the old wall rising from its inner edge. Its outer corners are cut at 45 degrees. It runs on under the walls round the timber street, so it is one loop of about 800 m |
| Ring street | 8 m | Clear. Along the moat: a stone coping low enough to step over, a mooring post every 12 m, every third one a lamp post |
| Inner row | 18 m | Buildings |
| Back street | 6 m | Clear |
| Outer row | 16 m | Buildings, against the wall |
| Outer wall | 8 m | A curtain 27 m high with a closed stage of stone on it, loops toward the town, under a roof: sheer to eaves at 34 m. Corner towers, a turret where the aqueduct comes through, buttresses where open ground lies before it, and a shut gate at the end of the east and west gate streets: the edge of the world |

**The old wall, seen from outside.** Its outer face is what the ring street looks at across the moat, all the way round. Under each of its towers and turrets a foot stands out into the moat on a plinth, from the bed to the gallery's wall, under its own slates (nine of them: a foot gives way to a gate's bridge, a culvert, or the walls round the timber street). The gallery's loops show on this face every 12 m, as they do inside, and so do the wall's two courses. The feet are square on purpose: a slanted one would make, with the wall, a corner that is climbed by kicks to the top.

**Ways out of the old town.** A gate through the north wall at x -13, one through the east wall at z -130, one through the west wall at z -10, each arched, with a lantern in its passage and a bridge over the moat (the east bridge carries two houses); and a gate through the end of the walls round the timber street, onto the square. Two more, hidden: at the canal's head the boards across its arch break, and the way runs under the lane and the old wall to the moat; at its foot the iron grate hangs part-raised and is passed in a slide.

**The water, all of it gone, is one system.** Aqueduct from the castle's water tower, over the ring at 22 m, into the turret on the old north wall; canal; the two arches into the moat; round the moat; out by a channel from its east arm (`ring/race.js`), which runs south under the ring street, lies open between the stables and the mills, and turns under the end of the back street into the mills' race; the race, as deep as the moat, between the two mills and their wheels to a shut sluice in the outer wall. The rack at the race's head hangs part-raised, as the canal's grate does: a slide passes it. A water stair goes down to the moat's bed by each way out of town, and three into the basin.

**North: the Lodge** (`ring/north.js`). The hospital: a chapel with a bell tower (a stair inside to a door onto the chapel roof at 10 m and a belfry at 20 m), an aisled hall with its beds, two ranges of almshouses, a garden, a burial ground. Houses in two rows. The masons' yard behind the cathedral: lodge, tracing house, a scaffold on the town wall to 16 m with a hoist, stone in stacks, a saw pit, a kiln, a house left half built. East of the aqueduct, houses and a granary with buttresses to its 16 m eaves.

**East: the Basin** (`ring/east.js`). Five long brick warehouses on the inner row, one of them entered: a hall with a well open to its ceiling, two lofts round it, loading doors onto stages over the streets and the quay. Gable-on and flat-roofed warehouses by turns on the outer row. The basin is the moat widened into a dock: coping, mooring posts and rings, four barges aground, and a crane on its own pier (treadwheels inside, six flights to the jib floor at 16 m, the jib out over the basin and its tail to a warehouse roof).

**South: Timber Town** (`ring/south.js`). The Horse Fair in front of the start: trodden ground with tether rails, and between each pair of rails a pen closed by wattle hurdles that break; troughs, a cross, a dry well, booths, wagons, and the fair's two standards where the gate's arch frames them. The road from the gate to the ropewalk's door and the back street across it are clear. An inn round a yard with a gallery. Stables with a hay loft and cart sheds. The Shambles: seven rows with six jettied lanes. The tanners: pits, a bark barn, two drying sheds with open floors. Ten houses with two kick lanes. The ropewalk, 246 m under one roof against the town wall, its track clear from end to end. A windmill on a turf mound in the south-west corner. The mills in the south-east, one each side of the race.

**West: the Tenters** (`ring/west.js`). The dye house, entered: vats, a gallery, a taking-in door onto a stage. The dyers' yard with six stone vats. A drying loft of open timber, two galleries round a nave, a louvre at the top. Houses in two rows with three kick lanes. The tenter ground: 39 rails in four sets, cloth on every third, the gate street and a walk kept clear through them.

**The castle** (`src/world/castle.js`), north of the ring on the line of the north gate. A dry ditch with a stone slope at 45 degrees and a bridge. A front curtain with a walk, a gatehouse, and an outer ward 4 m up: stables, barracks, smithy, stores, well. An inner gate and ramp to the inner ward, 10 m up: the keep (floors at 16 and 29 m, a roof sunk within its walls at 42 m, wall head at 51 m), the great hall, the chapel. Corner towers with spires. The way down runs from the inner ward through both gates, over the ditch, through the ring's wall and down to the north gate. From the keep's roof the one way out is a window on that line: a leap from it comes down on the inner gate's ramp.

**Air.** Each side has the air of what is done there (the burial ground's cold blue in the north-west, the canal's green in the basin, the cloister's pale teal over the tenters, sour yellow-green over the tanners, lamplit amber over the fair), and each entered building has indoor air.

**Checks.** One file per part (`test/ring-*.test.js`, `test/castle.test.js`): every route named above is taken by a scripted player, the streets are measured clear, everything that can be seen from where a player can stand is drawn, and random play runs from the places a body might be caught in. 415 checks in all.

**The audit (2 January 2027).** Before it was played, the new ground was gone over against the old city's standard, first by sweeps and then by eye:
- *Whatever can be seen is drawn*, from every place a body can stand at every height on the whole map (two million looks). The street scan had stopped at the old south wall. Found and filled: a metre-high gap under the start street's houses where they cross the moat. Both scans are now checks.
- *Nothing floats*: every group of solids that touches nothing else was listed (71) and is a cart on drawn wheels, a rail on drawn posts, or something hung.
- *Random play* from every standable place on a 5 to 9 m grid, about 16,000 minutes in all, standing and broken. One stop of the game, on a castle roof: standing up from a crouch beside a sharp eave put the runner inside it. Fixed in the movement code, with a check. No one left the world from any place that can be reached; no one was held fast.
- *Climbers at the edge of the world*: from every high place beside the outer wall and in the castle. They got into the outer wall's open gallery from the aqueduct and from the granary's ridge, and from its roof off the world: hence the closed stage and the eaves at 34 m. `test/ring-wall.test.js` keeps trying.
- *Nothing living is modelled, nothing is placed by chance in the new files, no water, no rail that is drawn and not solid*: searched for, none found.
- *By eye*, about 100 views: the old wall's outer face (above), the square (above), and every water mouth, which was a square hole under a lintel and is now arched.


**Not built.** Posterns at the old wall's corner stair towers and from the cloister's undercroft; the north side's saw pit and the tanners' pits are walled above the ground, not sunk. The keep's faces are plain below its corbelled head. By arithmetic, a ridge that faces the outer wall could carry a jump over it at very high speed; whoever leaves the world is put back at the start.

## Not done

- A hidden link for every pair of districts. There are four; the market and the cloister, and the north green, have none, and are open to each other by street as it is. More are to come with new districts, where there are masses to put them through.
- Sound of any kind.
