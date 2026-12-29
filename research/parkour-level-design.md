# Size the gothic city to one jump

## Conclusion

No studio studied here (DICE, Techland, Arkane, Looking Glass, Eidos Montréal) has published street widths, roof gaps, storey heights or how far apart the ways up are. The lessons are sourced. Every Lyghtfoot dimension is inferred from the game's own movement figures and checked against real late-medieval towns. Both parkour cities are networks of rooftops, with the street as the edge. Both broke where the geometry outran the movement: towers too tall, roofs too low or too steep, gaps too wide, too few links between clusters. For a 150–250 m gothic sandbox:

- **Storeys of 2.8–3.0 m.** One storey fits the 4.0 m jump-and-pull-up. Two storeys (≤6.2 m) fit the 6.7 m run-up. At 3.4 m per storey, every two-storey wall would be 0.1 m out of reach.
- **Roof gaps by class.** Up to 4.5 m is routine and up to 6.5 m is committed. From 6.5 to 9 m, only onto a flush wall, where a short jump ends in a pull-up. Never 14 m or more.
- **Street classes.** Lanes of 3–4 m are the ways up. Streets of 5–8 m are jumped at roof level. At most one street of 14 m or more.
- **A way up at least every 20 m of street**, so one is always within the street-level fog's 50% fade, about 17–23 m.
- **A fork every 20–30 m on the roofs**, with 2–3 exits off every block edge.
- **Jettied timber means "no climb", and it also bridges roofs**: each jettied storey narrows the gap by about 1.1 m.
- **Chimneys 3–4 m wide.** A 5 m chimney barely climbs.

## 1. Glass and Villedor: continuous roofs, streets as the edge

DICE tested play nearer street level and chose rooftops as more fun. The game's lowest point is the first mission's street (verified, [Film Stories](https://filmstories.co.uk/features/designing-the-city-of-glass/)). Odeldahl describes "many linear paths that often intersect". Districts are split by avenues or water a runner can't cross, joined by a few skybridges fixed early (verified, same). Clusters join through few routes, forcing detours (verified, [GMTK](https://huggingface.co/datasets/taesiri/GMTK-Transcripts/viewer/default/train?p=349)).

Techland's City Builder filled street-bounded quarters with "tight rows of buildings", so each block is one continuous run of roofs (verified, [80.lv](https://80.lv/articles/dying-light-2-art-direction-and-technical-side-of-the-game)). Roofs are the safe "level zero"; the streets belong to the infected (verified, [Techland](https://techland.net/blog/the-development-process-behind-dying-light-2s-environments-and-buildings)). Interiors were added late, as quick passes through buildings (verified, [80.lv](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments)).

Old Town, the nearest thing to a gothic city, was harder to build parkour on than the Slums. Dying Light 2 flattened its pointed roofs because they were hard to traverse (verified, Techland; 80.lv). Central Loop's "much greater height differences" needed updrafts and a glider (verified, 80.lv), which critics said made ground parkour matter less (reported, [NME](https://www.nme.com/features/how-dying-light-2s-parkour-stumbles-into-mediocrity-3282597)). Neither studio gives counts of height layers, building spacing or how often routes branch (not found). Any height step the moves can't cover either blocks the route or needs a new device (inferred).

## 2. Close range: bounded ledges, rhythm, one behaviour per shape

Kulon says a first-person ledge must show where it starts, where it ends and which way the route continues (verified, [DTF summary of GDC 2018](https://dtf.ru/gamedev/81487-kak-v-dying-light-ustroen-parkur)). Techland spaced ledges "at set distances" in a rhythm. It put sharp forms low and soft forms high, to separate the street from the roof (verified, [80.lv](https://80.lv/articles/dying-light-2-art-direction-and-technical-side-of-the-game); [Techland](https://techland.net/blog/the-development-process-behind-dying-light-2s-environments-and-buildings)). Brink's rule: vault what you can see over, and mantle only what is above your head (verified, [Game Developer](https://www.gamedeveloper.com/design/gdc-europe-perfecting-the-smart-parkour-traversal-system-in-i-brink-i-)). Arkane relies on asymmetric junctions, on corners that reveal what is next, and on hidden spaces that stay visible from the main ones (verified, [Lee](https://80.lv/articles/8-common-problems-with-level-layouts-explained-by-dishinored-2-level-designer); [Carrier](https://www.gamedeveloper.com/design/level-design-deep-dive-i-dishonored-2-s-i-clockwork-mansion)). Catalyst's coloured slide lines and Dying Light 2's yellow boards don't carry over, because Lyghtfoot has no guidance colour. What carries over is that each shape always behaves the same way (movement-references.md §B5, §C4.5). Lyghtfoot's grab rule already gives that split: a flush face with a visible top means "climb", and any overhang means "no" (inferred).

## 3. Vertical circulation: helped up, cheap down, spacing unpublished

Dying Light 2 shortens the climb from street to roof with ramps, winches and springboards: "we don't want you to stay on the street" (verified, [Techland](https://techland.net/blog/the-development-process-behind-dying-light-2s-environments-and-buildings)). Dying Light 1 breaks falls on trash piles and vehicle roofs (verified, [wiki.gg](https://dyinglight.wiki.gg/wiki/Freerunning)). DICE cut a skyscraper district because climbing façades was too slow (verified, [Film Stories](https://filmstories.co.uk/features/designing-the-city-of-glass/)). Reviewers climbed the same drainpipes dozens of times (movement-references.md §B4), which is what happens when a few connectors serve every route (inferred). No studio says how far apart the ways up are (not found).

## 4. What stopped flow: edges with one exit or none

Game Maker's Toolkit (GMTK) names Catalyst's three "no"s: towers too tall, buildings too low to land on, and gaps too wide (verified, [GMTK](https://huggingface.co/datasets/taesiri/GMTK-Transcripts/viewer/default/train?p=349)). DICE had no tool to flag which gaps could be jumped, and resized districts after building them (verified, [Game Developer](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)). Players add chokepoints and dead ends (reported, [ResetEra](https://www.resetera.com/threads/mirrors-edge-catalyst-city-of-glass-half-empty.1463230/)). Techland had steep roofs, roof vegetation, and hand-placed hooks left floating after layout changes (verified, [80.lv](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments); [PlayStation Blog](https://blog.playstation.com/archive/2014/12/04/challenges-implementing-natural-movement-dying-light)). Thief (2014) joined pockets of about 100 × 100 m with squeeze points and limited rope arrows to fixed anchors (verified, [Game Informer](https://gameinformer.com/b/features/archive/2014/04/07/afterwords-thief)). Critics found only a few routes, all of them the designers' (reported, [PCInvasion](https://pcinvasion.com/thief-pc-review/2)). The common cause: an edge where the exits you can reach drop to one or none (inferred).

## 5. Scale: game figures are indirect, town figures are firm

| Quantity | Game evidence | Real towns |
|---|---|---|
| Course | Catalyst time trials take about 30–40 s (verified, [PC Gamer](https://www.pcgamer.com/the-best-mirrors-edge-catalyst-dash-routes-so-far/)): about 210–290 m at the reported ~7 m/s run speed (inferred). Old Villedor is about 1.0 × 0.9 km (verified, fan-measured, [PowerPyx](https://www.powerpyx.com/dying-light-2-full-world-map-revealed/)) | — |
| Block | tight rows of buildings (verified, 80.lv) | plots 20–25 m deep (reported, [LAMAS](https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-4072-1/dissemination/pdf/LAMAS_Vol50_55-60_NumberIPoultryAndDevelopmentMedievalCheapside.pdf)), so blocks 40–60 m deep (inferred) |
| Frontage | — | about 5–8 m (verified, [Urban History](https://www.cambridge.org/core/journals/urban-history/article/framework-and-form-burgage-plots-street-lines-and-domestic-architecture-in-early-urban-scotland/4FC18665945BC7A9144C4C9165838A5A)) |
| Street | not published | lanes under 4.27 m; "streets of note" 7.32 m (verified, [Statutes](https://www.british-history.ac.uk/statutes-realm/vol5/pp603-612)); principal streets 8.5–23 m (reported, [Lilley](https://www.academia.edu/1040203/Designing_the_medieval_new_town); verified, Urban History) |
| Storey | only "three stories to the ground" (verified, [Game Developer](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate)) | 2.59–3.20 m (verified, Statutes) |
| Jetty | — | 0.52–0.60 m per storey (verified, Urban History) |
| Roof pitch | pointed roofs flattened (verified, 80.lv) | 45° or more (reported, [Designing Buildings](https://www.designingbuildings.co.uk/wiki/Timber_roof)) |

## 6. Dishonored and Thief: loops, and layers set by reach

No studio states a route count (not found). Arkane's Steve Lee treats a level as a "possibility space" (verified, [Lee](https://80.lv/articles/8-common-problems-with-level-layouts-explained-by-dishinored-2-level-designer)), and its layouts loop rather than dead-end (verified analysis, [Nesterenko](https://teletype.in/@game-designer-notes/Dishonored_LevelDesign_ru)). Randy Smith's "zero-failure path" (Thief) comes with a warning: fewer routes, or routes that need complex timing, reduce affordance (verified secondhand, [Yang](https://www.blog.radiator.debacle.us/2011/07/dark-past-part-4-useful-post-or-randy.html)).

Blink reaches about 10–15 m (reported, [wiki](https://breezewiki.discard.no/dishonored/wiki/Blink)), so Dishonored's layers can sit storeys apart. Lyghtfoot's 4 m reach forces one-storey steps, as in Thief (inferred). Both games feed an outdoor approach into a building you can enter. Dishonored has streets before the mansion (verified, [PC Gamer](https://www.pcgamer.com/uk/the-making-of-dishonoreds-greatest-mission-lady-boyles-last-party/)); Thief II has rooftops the guards can't reach (verified analysis, [Ventcrawlers](https://ventcrawlers.blogspot.com/2020/03/the-almost-perfect-level-design-of.html)). The loops-versus-dead-ends quote credited to "Christophe Peters" belongs to Zi Peters of Sumo Digital (Hitman 2), not Arkane (verified, [Game Developer](https://www.gamedeveloper.com/design/from-pen-and-paper-to-blockouts-how-level-designers-craft-iconic-stealthy-encounters)).

## 7. Prototyping: skeleton first, blocks built to fixed measurements, no gap checker

DICE built in this order (verified, [Van Daele](https://www.digitalartsandentertainment.com/article/291/Alumnus+Lukas+Van+Daele%3A+Mirror%27s+Edge+Catalyst+); Game Developer):
- the road and skyline skeleton first;
- then beat documents with durations;
- then building blocks in simple grey geometry, each iterated on its own, with coloured ruler props showing the movement rules.

Automated movement tests ran on every check-in, and designers reviewed each other's work weekly. Techland moved paper cut-outs on a table, then tested grey-box buildings of "set dimensions" before any concept art (verified, [Techland](https://techland.net/blog/the-development-process-behind-dying-light-2s-environments-and-buildings); [80.lv](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)). Lee says to start small, because big spaces push players to sprint (verified, Lee). DICE never checked gaps against what the player can actually jump (verified, Game Developer).

## Direct answer: dimensions for the sandbox

All values are inferred. If "hang 0.8 s" means total airtime, gravity is about 21.25 m/s² and take-off speed 8.5 m/s. The project's jump, catch and fog figures hold up. At 9–12 m height, half the scene is lost to fog at about 23–30 m.

One correction, for chimneys. Each kick gains 7.5t − 10.6t² metres of height, where t = (wall spacing − body width) ÷ 6.5. For a body 0.6–1.0 m wide, that gives:
- about 1.3 m per kick at 3 m spacing;
- about 1.0–1.2 m at 4 m;
- only 0.2–0.6 m at 5 m.

A 9 m climb takes 2–3 s at 3 m and 9–30 s at 5 m.

| Element | Value | Why |
|---|---|---|
| Storey / eaves | 2.8–3.0 m; eaves ≈6 / 9 / 12 m; main roofs at 9 m | 1 storey ≤4.0 m; 2 storeys + parapet ≤6.2 m |
| Climbable top above the feet | ≤3.6 m from a jump; ≤4.5 m from standing; ≤6.2 m from a run | 0.4–0.5 m under the 4.0 / 4.9 / 6.7 m limits |
| Never climbable | flush ≥8 m, or overhung | 6.3–7.9 m is a near miss |
| Lane | 3–4 m, flush walls | chimney; one stride at roof level |
| Ordinary street | 5–6 m stone, 6–8 m jettied | roof gap stays jumpable |
| Principal street | ≥14 m | beyond the slide-jump catch (13.2 m) |
| Level roof gap | ≤4.5 routine; 4.5–6.5 committed; 6.5–9 catch only; 9–13 slide only | routine ≈60% of the 7.2 m max (my judgement) |
| Gap up / down | +1 m lands at 1.3–5.9 m; +2.3 m catches at up to 7.2 m; down one storey lands at ≤9.6 m | catch at pull-up height |
| Wall-run crossing | ≤15 m along a flat flank wall | 18 m run, minus margin |
| Ways up | ≤20 m apart, plus every junction | within the 17–23 m street fade |
| Roof forks | every 20–30 m (≈2–3 s) | within the roof-height fade |
| Block side | 30–45 m | a corner choice every 4–6 s |
| Court / square | ≤35–40 m | 90% fade at 41–54 m |

## Gaps

- No studio has published layout dimensions, how far apart the ways up are, or how long a run goes before a decision (not found).
- Unknowns that shift the rows above: body width, wall-run jump-off speed, fall rules, how far eaves overhang, and whether air control speeds the player toward a chimney wall.
- Not read: Catalyst's SIGGRAPH 2015 PDF, or Kulon's full talk.

## What this means for Lyghtfoot

1. **Count parapets in climb heights.** A 1 m parapet turns a 6 m eave into a 7 m near miss. Use 2.8 m storeys with parapets of 0.6 m or less, or no parapet. Neighbouring roofs differ by one storey, never two, unless there is a top in between.
2. **Two building types with fixed behaviour.**
   - *Flush stone with parapets:* faces you can climb, edges that catch, chimneys, wall-runs.
   - *Jettied timber with eaves:* no climb and no catch, but narrow roof gaps.
3. **Jetties in the arithmetic.** The gap between faces is the street width minus about 1.1 m per jettied storey. A 7 m street leaves 4.8 m after two jetties; a 4 m lane nearly closes after three. Jettied lanes connect roofs but cannot be climbed: a kick hits the overhang. Put a way up within 10 m of each lane end. Break jettied runs over 40 m with a chimney or a stone building. Keep slots between jetties ≥1.5 m or ≤0.5 m.
4. **Gaps over 6.5 m land on parapets, never eaves.** A parapet catches a short jump. An eave is a lip the player slides under.
5. **Mix the ways up.** Use stairs of tops ≤3.6 m apart, 3–4 m chimneys with flush tops (an eave blocks the exit), run-up walls of 4.5–6.2 m, and buttress set-offs sloped at 45° or less.
6. **At most one wide divider.** Cross a ≥14 m street with two or more arches. Put a way up within 10 m of every descent landing.
7. **Main roof lines at ≤35° pitch, or along parapet gutters about 1.2 m wide.** At 45–60°, uphill speed drops to 4 m/s or less, so use those pitches for descents.
8. **Boundaries: flush walls of ≥8 m, with no wall facing them within 6 m.** A facing wall that close makes a chimney.
9. **Plan from the roofs.** Fog thins only above about 14 m, which is above the 9–12 m roofs. Lower that threshold to just under the main eaves.
10. **Check every gap, drop, wall and chimney against the movement limits with a script.** Then time first-time players with no markers, and note where they stall.
