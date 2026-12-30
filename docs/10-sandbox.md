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
| The stack | a hoist door 9.5 m up its north side, and no other | four flights of stairs to an open top at 28.9 m, the highest place to stand in the city |

## Ways up, by difficulty

- **Anyone:** stairs (corner towers, cathedral aisles, foundry inside and out, refectory, store); sheds and crates; a jump and a pull-up onto anything up to 4 m above your feet.
- **With a run-up:** a shed and then the 8 m roof behind it; the market's arcade terrace (5.4 m); each stage of a scaffold; the tomb against the chapel and then the chapel roof; the piers under the cathedral's south gallery. No roof is within a run-up of the street itself.
- **With kicks:** both cathedral towers; the foundry flue; the wall towers.
- **Out of a slide:** the sacristy, the guardroom and the store roof (6.05 m, see below).
- **With speed:** roof gaps wider than 7.4 m; the slide off the market hall onto the arcade terrace.
- **Down the catslide:** the stack's hoist door (see below). Nothing else reaches it.

## Set pieces

Each is a place where a harder move pays, with an easier way beside it.

| Where | Easy | Hard |
|---|---|---|
| Nave | walk the floor | from the south gallery, one jump onto each of four chandeliers in rhythm |
| Nave roof beams | reached only through a tower | cross the nave 12.6 m up on beams 0.6 m wide |
| East tower | climb to the gallery or the passage and stop | carry on to the door onto the nave roof at 17.6 m |
| West tower | same | the belfry windows at 26 m, then a jump down onto the plaza roofs |
| Market booths | climb one | run the line of four, a jump on each landing |
| Market hall roof | run over it | from the ridge, run down the east slope, slide, jump from the lip: 15 m/s and a 13 m jump onto the roofs across the square |
| Canal | bridges | the wall run across on the water gate; a slide jump clear across; the pipe |
| Foundry flue | out at the roof door (10 m) | on to the rim at 24 m |
| Drying ground | walk between the rails | run the rails, or slide under them |
| Wall walk | walk it | a lap at speed |

Two things learned from the scripted players that a person will have to find out:

- Sprinting over a ridge throws you clear of the slope beyond, and no speed is gained. Run down from the ridge, then slide.
- Carrying on up a shaft from a doorway needs a run-up through the doorway, to reach the far wall while still rising.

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

**The stack: the one ledge harder than that**

The brick tower that closes the alley is the foundry's stack, 30 m high. It is solid to 9.5 m and hollow above, and its only door is a hoist door in its north face with its sill at 9.5 m. Across a lane from that face is the flat roof of a coal hole, 3 m high. The door is 6.5 m above the flat, and a run-up reaches that only if the player leaves the flat at 15.5 m/s. A slide on the level gives 12.5 m/s.

The speed comes from a roof. The house north of the stack has its back roof carried on down over a lean-to to that flat, as back roofs are: a catslide. It is one slope at the house's own pitch, from a ridge at 19.7 m to the flat at 3 m.

The move:

1. Pull up onto the flat roof from the lane.
2. Walk up the roof, to 10 m or higher. Turn round.
3. Run down. Once moving, drop into a slide.
4. On the flat, jump, and hold forward into the stack: the run-up and the pull-up carry to the sill.

What decides whether it works:

- **How high the slide starts.** From 7 m it arrives at 15.2 m/s and falls short. From 10 m it works if the jump is well placed. From 12 m and higher it arrives at 17 to 19 m/s and the jump can be made almost anywhere on the flat.
- **The jump has to be on the flat.** Speed along the ground is what a run-up counts, and on the slope part of the speed is downward.
- **Crouching from the top does not slide.** A slide starts only above 6 m/s, as everywhere else; held from a standstill, crouch creeps down the roof.

What does not reach the door, each tested: a run-up out of a slide along the flat (a hand to 8.9 m, the sill is at 9.5 m); running down the roof without sliding; a slide from only 7 m up.

Inside, four flights go up to an open top at 28.9 m inside a parapet. Nothing in the city is higher to stand on. The west and alley faces of the tower are as they were in the first slice.

This replaced a free-standing coal chute on trestles in the yard, which did the same job and looked like what it was: a thing built for one move. The roof is a roof; the flat is a coal hole; the door is where a hoist door would be.

Not built, on purpose: a slope that turns upward at its foot. A jump adds its height to whatever upward speed the player already has, so a slide up a 20 degree lip at 16 m/s would jump about 9 m.

Not looked for: an expert's way in from the 16 m roof beside the stack, by dropping past the door and steering into it.

**Nothing a hair too tall**

A runner steps over anything up to 0.35 m and vaults anything from 0.45 m to 1.4 m in a fifth of a second, keeping their speed. Anything between 0.35 m and 0.45 m stops them dead. Nothing in the street is in that band: sacks are 0.34 m each, cellar gratings rise to 0.35 m, the steps of the cross behind the choir are 0.35 m. `test/world.test.js` scans the whole city for it.

**The wall**

| Part | What it is |
|---|---|
| Lower walk | 11 m up, 4 m wide, open to the city. Where a lane runs under it (north and south) it stands on deep arches; the recesses hold stores, a watch hut and a walled-up postern. Reached by the corner tower stairs and by an open flight up the north wall from the lane behind the cathedral. |
| Curtain | 22 m. Masonry with its scaffold holes showing; raised at some later date, in paler stone, from 15 m. |
| Gallery | A roofed walk along the top of the curtain, closed to the outside by its own wall. One circuit of the city at 22 m. Nothing easy leads to it. |
| Wall towers (4) | Astride the walk and the curtain. The lower walk passes through under two arches; above them the tower is one shaft, 3.4 by 3.2 m, climbed by kicking from wall to wall up to the gallery floor. |
| Turrets (8) | Small towers on the curtain only, which the gallery passes through. |
| Mural stairs (2) | A flight inside the thickness of the curtain, from the lower walk to the gallery. Shut at the foot by an iron gate barred on the inside. |
| Hoist | A timber stage run out from the north gallery, in line with the cathedral. A running jump from its end lands on the cathedral roof. |

The outer wall is still what keeps the player in the city. The research on real walls (`research/fortification-reference.md`) found no real parapet this player could not get over, and gives a roofed walk as one of three real ways to close a wall top; that is the one used.

**What only skill reaches**

- The gallery, by a wall tower. From it every roof against the wall can be dropped onto. (The hoist on the north gallery used to be one jump from the cathedral roof. Since the plan grew, the wall is over 40 m from the cathedral and that jump is gone.)
- The top of the stack, by the catslide roof. Nothing else reaches it.
- Cutting the bar of a mural stair's gate from the inside. After that the stair is open from the lower walk, and the gallery, the drops and the jump to the cathedral are a walk away until the game is restarted.

**Hidden ways**

| Way | From | To | Notes |
|---|---|---|---|
| Crypt and tunnel | Cathedral west aisle | Burial chapel | As before |
| Culvert | Canal bed, west wall | Up through the foundry floor | The foundry's drain |
| Dry well | The well in the cloister | Cathedral crypt | Down only: the shaft is 4.3 m and cannot be jumped out of |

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

## The plan, grown

The quarters west and east of the middle were first drawn at the size the streets had before buildings were made taller. Streets were 4 to 6 m wide against the plaza's 16 m and the first street's 7 m, and everything standing in them was that close together.

They are now drawn 1.35 times larger in plan (`GROWTH` in `src/world/plan.js`), measured from where each quarter meets the middle and from the south wall:

| | Before | Now |
|---|---|---|
| City inside the walls | 152 m by 110 m | 195 m by 148 m |
| Lanes | 4 to 6 m | 5.5 to 8 m |
| Rings round the market hall | 4 to 8 m | 5.5 to 11 m |
| Space between things standing in a street | as drawn | 1.35 times as far apart |

What scales and what does not:

- **Scales:** where every building, wall and street is; how long and deep each building is. A house is rebuilt at its new size with more window bays, not stretched.
- **Keeps its size:** every door and window, wall openings, furniture, barrels, carts, tombs, lamp posts, lanterns, pictures on walls, scaffolds, the well, and the foundry flue (which is climbed by kicking between its walls). Heights do not change.
- **Does not move at all:** the first slice, the cathedral, the stack. Everything attached to them stays with them.

What followed from it:

- **A green behind the cathedral.** The north wall moved 38 m north with the quarters. The ground between it and the cathedral is now grass with a path to the flight up the wall, a cross, trees and two benches. It is the largest open ground in the city.
- **The tunnels turn.** The crypt's tunnel to the chapel and the well's passage to the crypt each gained a leg, because their far ends moved.
- **The hoist's leap is gone.** The north gallery is too far from the cathedral roof.
- **Cloister Street no longer runs at the sacristy.** It meets the cathedral further north. The sacristy is run at across the lane.
- **Less stands in the street.** Market booths 5 to 3; about half the cellar gratings and casks; three rows of five tombs where there were four rows of six.

The tests still describe the city in the plan as first drawn. `test/planview.js` says where a point of that plan is now.

## Stairs

Stairs are walked on as one smooth incline, so that nothing catches a foot. They are drawn as they would be built (`stairs()` and `flights()` in `src/world/kit.js`):

- Risers are 0.19 m, or as near as divides the climb evenly.
- **A timber flight** is treads between two stringers, open underneath, with a handrail on posts down any side that has no wall. The rail is drawn only.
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
- checks there is ground under every half metre of the city;
- checks that the fog never changes colour abruptly between neighbouring metres out of doors;
- checks that nothing in the street is too tall to step over yet too low to vault;
- makes each run-up out of a slide with real inputs (sprint, crouch, jump), and checks the same ledges are out of reach at a run;
- goes up the catslide roof, slides down it and into the stack's door with real inputs, with the jump early and late; checks that a slide from too low, a run down without sliding, crouch held from the top, and a slide run-up along the flat all fall short; walks the stair inside;
- runs 60 minutes of random play from 20 starting points, with doors shut and with every door broken, failing if anyone leaves the city or is held fast.

None of this replaces playing it. Nothing here has been felt by a person yet.

## Not done

- Only one hidden link between districts (crypt to chapel); the research asks for one per pair.
- Sound of any kind.
- The south-east and south-west corners beside the timber street are still solid masses.
