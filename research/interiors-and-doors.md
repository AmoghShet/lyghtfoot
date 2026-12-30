# Tall, flush interiors keep the run alive

**Conclusions that change the build**

1. **Build each interior as one line of motion with its exit in view.** Criticised interiors are cramped climbs, long corridors and forced stops. *High.*
2. **Build higher than engine defaults.** The head reaches 3.48 m; a 3.0 m ceiling cuts a 9 m/s jump from 7.4 m to 4.8 m. *High.*
3. **Size openings for a box that cannot slide round corners.** A jamb touched head-on kills all speed. *High.*
4. **Any flush gap under about 5 m is a climb; 2.5–3.5 m climbs best.** Kicks gain about 1.4 m each there, so stair wells, hoist shafts and courtyard gaps are the vertical spine; a ceiling is how a level says no. *High.*
5. **Keep door-breaking a sword swing; add no break-on-contact.** Change one thing: the blade should break doors for the whole visible slash. *Swing: high. Change: medium.*
6. **Use gothic logic, not gothic sizes.** Naves are 12–16 m wide; passages and stairs 0.4–1.2 m. Keep the stacking, rescale the widths. *Medium.*
7. **Make the dark readable by rules, never lamps.** Note D assumed a 60–70° view; at the real 78°, a cue read at 13 m must be at least 0.3 m. *Medium.*

Tags: *verified* = source read; *reported* = secondhand; *inferred* = reasoning, including arithmetic on `src/` values.

## Shipped interiors work as a line with the exit visible

Mirror's Edge's office chase is one line: glass, desk vault, stairs, a vent drop, a wall-run, a door out (verified, [GamesRadar guide](https://dl.gamesradar.com/guides/mirrorsedgeguide.pdf)). Ghostrunner kept "the next thing … always in the field of view" (verified, [Inverse](https://www.inverse.com/gaming/ghostrunner-interview-cyberpunk-hotline-miami)). Arkane avoided tight wall passages and kept back rooms visually connected to main halls, with readable room functions (verified, [Game Developer](https://www.gamedeveloper.com/design/level-design-deep-dive-i-dishonored-2-s-i-clockwork-mansion)). Techland fixed parkour dimensions in greybox but published none (verified, [80.lv](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)); nor does any target game (movement-references.md §C2).

Documented failures:
- Exits behind the player: stopping is "like hitting a brick wall at high-speed" (verified, [WoLD](https://www.worldofleveldesign.com/categories/level_design_tutorials/one-mistake-in-mirrors-edge.php)).
- Cramped rooms with fiddly vent climbs (verified, [qntm](https://qntm.org/mirror)).
- Half-hour stretches of corridor (verified, [HonestGamers](https://www.honestgamers.com/7561/playstation-3/mirror-s-edge/review.html)).
- Dead ends in focus tests (verified, [VICE](https://www.vice.com/en/article/a-behind-the-scenes-look-at-the-best-mission-in-titanfall-2/)).
- Walls hard to tell from doorways (verified, Kotaku, in movement-references.md).
- Low ceilings cancelling vertical moves (reported, [ModDB](https://www.moddb.com/news/the-making-of-maze)). Narrow doorways: not found.

| Keeps momentum | Kills it |
|---|---|
| A timed barge through a door or glass, "without losing momentum" (verified, [guide](https://dl.gamesradar.com/guides/mirrorsedgeguide.pdf)) | A crawl vent high in a corner: "Momentum is lost" (verified, [qntm](https://qntm.org/mirror)) |
| A slide under gates or through a hole in a wall (verified, guide; [Uppsala](https://uu.diva-portal.org/smash/get/diva2:1767013/FULLTEXT01.pdf)) | Elevators, "even more caged" (verified, [HonestGamers](https://www.honestgamers.com/7561/playstation-3/mirror-s-edge/review.html)) |
| A drop through a vent into the room below (verified, guide) | A slow hatch with a forced wait (verified, [qntm comments](https://qntm.org/mirror)) |
| A time-swap mid-wall-run (verified, [VICE](https://www.vice.com/en/article/a-behind-the-scenes-look-at-the-best-mission-in-titanfall-2/)) | Turning a valve or wheel (verified, [Twenty Sided](https://www.shamusyoung.com/twentysidedtale/?p=9145)) |

A transition keeps momentum when the move already under way completes it (inferred).

## The tuning, not engine conventions, sets the sizes

Engine conventions suit walking: 3.0 m walls, 1.5–2.0 m halls, 1.1–1.25 m doors (verified, [Level Design Book](https://book.leveldesignbook.com/process/blockout/metrics)). Recomputed from `src/tuning.js` and `src/movement.js`, replacing Note A's assumed values (inferred):

| Quantity | Value | Indoors |
|---|---|---|
| Jump | 1.68 m, 0.82 s | Ceilings cancel upward speed: at 3.0 m a 9 m/s jump flies 4.8 m, not 7.4 m |
| Wall-run arc | +1.27 m at 0.63 s, ends level | Head peaks 3.4 m (floor jump) to 4.5 m (late entry) |
| Wall-run length | 18.4 m; 23 m entered at 13 m/s | Inside corners stop it dead (code comment) |
| Run-up climb | 4.9 m standing, 5.8 m at 9 m/s, 6.3 m at 13 m/s | The documented 6.7 m needs ~17 m/s banked |
| Pull-up | Needs 1.8 m headroom on top | Free beams, slab edges, jetties are lips, not climbs (rule 1) |
| Turning on foot | Radius 2.3–3.3 m at ≥9 m/s | Side doors need ~3 m run-out |
| Turning sliding or airborne | ≤1.4 rad/s: radius 6.4 m at 9, 9.3 m at 13 m/s | Note A's 5.6 m was too tight |
| Slide | −0.55 m/s per flat metre; from 12.5 m/s, run speed at 6.4 m, ends at 16.4 m | Releasing under 1.8 m leaves you crouched at 3.5 m/s |
| Kick rise | 1.15 m at 2 m spacing, 1.41 at 3, 1.19 at 4, 0.49 at 5, 0 at 5.5 | Note A's "avoid 2.5–3 m" is wrong: best width |
| Obstacles | Step ≤0.35 m; vault 0.45–1.4 m | 0.35–0.45 m acts as a wall |
| Hull | Axis-aligned box | Spans 0.85 m across 45° walls; never turns, so Note B's 0.42–0.58 m squeezes are impassable |

## Real interiors are cavernous or tight

| Type | Real interior | Vertical links |
|---|---|---|
| Cathedral | Naves ~12–16.4 m wide, vaults 22–43 m (reported, [list](https://en.wikipedia.org/wiki/List_of_highest_church_naves)). Durham nave 11.9 m, vault 22.2 m, aisles 6.4 m (verified, [Pitt](http://www.medart.pitt.edu/image/england/durham/cathedral/Durhamcath-dimens.html)). Utrecht triforium ~1 m wide, 16 m up (verified, [churchheritage](https://churchheritage.eu/visittips/the-utrecht-dom-church-secrets-of-the-attic/)). Roof space 10 m high and 14 m wide, 13 m tie beams, 75 m long (verified, [Swedish Wood](https://www.swedishwood.com/publications/wood-magazine/articles-tra-magazine/2025/9/how-notre-dame-rose-again/)) | Spiral stairs (vices) with 0.58–1.19 m steps, a door to the passage at each level, and a roof door at step 57 (verified, [Arch. Cantiana](https://www.kentarchaeology.org.uk/journal/103/west-front-rochester-cathedral-interior-design)) |
| Market hall / guildhall | York: bays 3.35 m, posts 0.4 m square, wall plate at 4.27 m (verified, [RCHME](https://www.british-history.ac.uk/rchme/york/vol5/pp81-88)). Cloth halls 108–125 m long (reported, [Structurae](https://structurae.net/structures/krakow-cloth-hall)) | Open ground-floor arcades (reported, [Aldeburgh](https://sites.create-cdn.net/sitefiles/31/8/4/318452/Heritage_Statement__Moot_Hall__Aldeburgh_minimum.pdf)) |
| Tenement / merchant house | Lübeck plots 8.1–9.5 m wide; hall 5–7 m high with hung sleeping boxes; 3–5 storage floors (verified, [Dehio](https://de.dehio.org/bauwerk/hansestadt-luebeck-wohnhaeuser)) | Stairs 0.6–0.8 m wide (reported, [Luckey](https://luckey-construction.com/blog/amsterdam-canal-house-loft-conversion/)). Hoist hatches through the floors (reported, [Rogers](https://www.chrismrogers.net/architecturehamburg)) |
| Warehouse / foundry | Granaries with up to six floors in the roof (reported, [Zwickau](https://www.stadtbibliothek-zwickau.de/de/kornhaus/foerderverein-kornhaus.php)). Treadwheels 6–6.5 m across (reported, [Zabytek](https://zabytek.pl/en/obiekty/gdansk-zuraw)). Casting pit 1.6 m deep (reported, [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S2352409X25004079)) | Stacked hoist openings. Storey heights not found |
| Clock / bell tower | Bruges stair runs of 108 and 113 steps (reported, [Full Suitcase](https://fullsuitcase.com/bruges-belfry-tower/)). Clock chamber ≥2.4–3.0 m; bell frame ≥1.8 m (reported, [Heywood](https://www.whitingsociety.org.uk/old-ringing-books/heywood-bell-towers-bell-hanging-01.pdf)) | Ladders and trapdoors (reported, Heywood). Plan size not found |
| Cloister | Walks 3.81 m wide and 33–34 m long, vault apex 4.27 m, walls 0.91 m (verified, [BHO](https://www.british-history.ac.uk/st-barts-records/vol2/pp130-142)) | Dormitory stair; gallery over the east walk |

Naves are too wide to kick and too tall to climb: height comes from stairs and passages. Secular widths fall in kick range: cloister walks 3.8 m, courtyard gaps ~4–4.75 m (inferred).

## Darkness reads through world rules

Fast games mark dark interiors: Ghostrunner 2 reserves a guide colour, Dying Light 2 adds guide lights (verified, [Creative Bloq](https://www.creativebloq.com/news/ghostrunner-2-level-design-secrets); [80.lv](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)). No unmarked precedent was found (inferred); players slightly prefer brighter paths (reported, [TU Delft](https://repository.tudelft.nl/record/uuid:4161e45d-ecf4-4ff7-a56e-3e54874e57e8)), so light can mark a route by accident. Route-neutral tools: floor/wall value separation under a learnable rule (verified, [Teichmann](https://gamedeveloper.com/design/-i-uncharted-4-i-artist-shares-tips-on-making-your-game-more-readable)), a minimum light level (verified, [ericw-tools](https://ericw-tools.readthedocs.io/en/latest/_sources/light.rst.txt)), restrained outlines (verified, [Pope](https://blog.playstation.com/archive/2019/10/17/lucas-pope-on-return-of-the-obra-dinns-art-style)). A big inside/outside brightness gap gets players lost (verified, [80.lv](https://80.lv/articles/dishonored-interiors-lighting-props)).

Adopt from Note D (inferred, medium): walkable tops ≥4 of 32 levels brighter than walls (never <2); nothing walkable below level 7/31; lights only from the building's own fixtures (if moving the route would move a light, delete it); every street opening glows equally; fixed exposure; ≤3 visible exits; one function object per room (altar, bell frame, furnace).

Checks on Note D's assumptions:
- 32 levels: `src/renderer.js` writes `floor(c·31 + dither)/31` to a linear-output canvas, so levels are evenly spaced in display values; the assumption holds (inferred).
- FOV: `src/player.js` uses 78° vertical (≈82° at 13 m/s), not 60–70°: 3.1 px/° at centre, not 4.1–4.8. A 20 cm ledge at 13 m is ~2.7 px; a 4 px cue needs ~0.3 m (inferred).
- Crimson's meaning stays open for the designer. `docs/02-visual-style.md` gives it to banners and stained glass; glass sits in openings, and red reads as "avoid" (reported, TU Delft).

## The swing beats speed

Note A inferred one city-wide rule, break on contact at speed; Note C recommended a swing. **The swing wins:**
1. "Nothing is automatic" (`docs/05-controls.md`); contact-breaking performs the breach for you.
2. A speed threshold is an invisible number: Half-Life's touch-breakables compare speed × 0.01 with health, so just below it the door is a wall (verified, [func_break.cpp](https://raw.githubusercontent.com/ValveSoftware/halflife/master/dlls/func_break.cpp)). In this game a wall costs all speed.
3. Shipped games break things with deliberate actions: punch or dash in Doom Eternal, strike or roll in Elden Ring (reported, [Twinfinite](https://twinfinite.net/guides/doom-eternal-break-walls/); [Fextralife](https://eldenring.wiki.fextralife.com/Illusory+Walls)). Dying Light 2's speed-bash, mistimed, leaves you "smooshed against the doorframe", and began as a player trick (verified, [PC Gamer](https://www.pcgamer.com/dying-light-2-lockpick-bash)).
4. Breaking doors is the sword's first job (`docs/08-decision-log.md`).

Mirror's Edge gives one button a breach that depends on state: punch standing, kick running, slide-kick, jump-kick (reported, [Destructoid](https://www.destructoid.com/pax-08-mirrors-edge-hands-on/)). Speedrunners always take the fastest form (verified, [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=159287675)). Bloodthief's mapping reference has one breakable entity, with debris, collision and reverb settings but no health or damage type, so what breaks it was not found; its doors are triggered movers (verified, [entity reference](https://blargis.github.io/bloodthief_docs/entity-reference)). A reviewer describes a crossbow blowing open shortcut walls (verified, [Indie Informer](https://theindieinformer.com/2025/09/22/bloodthief-impressions-bloodsucker/)).

Contact-breaking would have offered: no extra input (on touch, slide and sword share the right thumb, and releasing a 13 m/s slide drops to 9 m/s in 0.08 s; inferred); no early-press failure; one rule for glass, which the code does not break.

## What this means for Lyghtfoot

### (a) Sizes

| Element | Minimum | Comfortable | Reason | Conf. |
|---|---|---|---|---|
| Doorway width | 1.2 m (1.45 m at 45° to the grid) | 1.8–2.4 m | The box stops dead on a jamb; 1.2 m leaves ±0.3 m | High |
| Doorway height | 2.2 m, on-foot approaches only | 3.6 m on jump lines | Head reaches 3.48 m; a lintel hit is a wall hit | High |
| Corridor | 1.5 m wide; 3 m straight before a side door | 2.5–3.5 m wide | ±0.45 m margin; best kick width; 2.3–3.3 m turn radius | High |
| Room with wall runs | 6 m wide, 11 m flat wall | 8–12 m wide, ≥19 m wall ending in an opening | Jump-off carries 4.9 m; full run 18.4 m; corners stop it | Medium |
| Ceiling, walk-only | 2.2 m, short stretches | — | 3.0 m cuts jump length by a third | High |
| Ceiling, jumping | 3.5 m | 4.0–4.5 m | Head 3.48 m, plus any box jumped from | High |
| Ceiling, wall runs | 3.5 m | ≥5 m | Head peaks 3.4–4.5 m | Medium |
| Gallery edge | ≤4.0 m, 1.8 m clear on top | 2.3 m; ≤5.8 m by run-up | Reach; pull-up refused without standing room | High |
| Slide gap | 1.1 m tall | 1.2–1.3 m tall, ≤6 m long, 1.8 m headroom after | 1.0 m slide body; −0.55 m/s per metre | High |
| Stair well (kick) | 1.5 m between flush faces | 2.5–3.5 m; never >5 m | 1.4 m per kick, zero at 5.5 m | High |
| Stairs, obstacles | Risers ≤0.35 m; stairs 1.2 m wide; nothing 0.35–0.45 m on run lines | Real 0.15–0.23 m risers; vault boxes 0.6–1.2 m | Step-up and vault bands | High |

### (b) Set pieces (*medium* throughout; real dimensions sourced above)

| Building | Set piece | Move | Real dimension |
|---|---|---|---|
| Cathedral | Stair turret, a passage door at each level, roof exit | Kick up an open well 2.5–3.5 m across | Rochester roof door at step 57 |
| | Tie-beam run in the roof, entered at beam level, out among flying buttresses | Run, jump | 13 m beams, 75 m roof |
| Market hall / guildhall | A slalom through the post row | Turning on foot | Posts at 3.35 m centres |
| | Wall plate, then a long run at height | Run-up climb | Plate at 4.27 m; halls 108–125 m long |
| Tenement / merchant house | Walled hoist shaft, hatch over hatch, out the gable door | Kick climb | 3–5 storage floors |
| | Courtyard gap, house to rear wing | Kicks | About 4–4.75 m |
| Warehouse / foundry | Walled hoist void, floors ≤4.0 m apart | Kicks or pull-ups | Up to six roof floors |
| | The casting pit | Drop in, pull out (speed returned) | 1.6 m deep |
| Clock / bell tower | Kick chimney instead of 100-step runs | Kicks | Runs of 108 and 113 steps |
| | Bell frame to the louvres | Pull up | Frame 1.8 m or more |
| Cloister | Walk wall-run ending at a doorway, not the corner | 18.4 m run | Walks 33–34 m long; vault springing height not found |
| | Run along the arcade wall tops | Elevated run, wider than the 0.6 m box | Walls 0.91 m thick |

### (c) Doors: swing only; a clean break costs nothing

**Keep (high):**
- The swing never changes velocity; Mirror's Edge's timed barge also keeps momentum (verified, [guide](https://dl.gamesradar.com/guides/mirrorsedgeguide.pdf)).
- Debris does not collide (level rule 4).
- Every door breaks. Anything meant to stay shut is a bricked arch or a grille, not a door.

**Change (medium): let the blade break doors from 30% to 52% of the swing (0.13–0.22 s), not on a single frame.**
- Today the press must fall [0.3 + 0.126v, 2.85 + 0.126v] m out: 1.4–4.0 m at 9 m/s (0.28 s), 1.9–4.5 m at 13 m/s (0.20 s). The coordinator's arithmetic checks out.
- `swing()` ignores presses until the 0.42 s swing ends, so an early whiff guarantees hitting the door.
- The change widens it to 0.38 s and 0.29 s: timing forgiven, as the kick buffer does, no move performed.

**A miss** is the ordinary wall hit: run speed returns in ~0.1 s (`docs/03-movement.md`), so it costs the surplus above 9 m/s and ~0.3–0.5 s (inferred). **Open:** on touch, a swing ends a held slide (shared thumb).

**Layout (inferred):**
- Doors on one line ≥0.42v apart: ~4 m running, ~5.5 m sliding.
- A straight, visible approach ≥6 m running, ≥8 m sliding (assumes 0.25 s reaction).
- In walls over 0.8 m thick a stroke clipping the reveal fails; set leaves near the face (low).

**Feedback (medium).** `src/` has no audio or rumble today. Add:
- Three sound layers: blade hit, wood crack, debris tail with the space's reverb.
- A short camera kick along the stroke, not random shake (verified, [Nijman](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games)).
- A rumble pulse.
- A 30–50 ms freeze of sword and shards only; body keeps moving (low). Celeste's global 50 ms freeze is 2D (verified, [Player.cs](https://raw.githubusercontent.com/NoelFB/Celeste/master/Source/Player/Player.cs)), but Sakurai warns that freezing on every hit slows play (verified, [Source Gaming](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)).

**Designer's choice:** Note C would leave broken doors in place as a route record (useful without markers, at the cost of clutter). The code makes the door vanish, clears shards after 1.3 s, and restores doors on restart.
