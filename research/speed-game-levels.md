# Fold the routes so experts cut chords

## Summary

1. **The fast line is a chord across a fold.** Obvious routes snake, spiral or circle a hub; fast lines cross by gap, window, upper path or drop. Bloodthief's inbounds records sit near the developer's times; the big gains leave the route (verified, [speedrun.com API](https://www.speedrun.com/api/v1/leaderboards/9doxjr3d/level/9zpzmoxw/7kj0pnn2?top=1)).
2. **Most fast lines were found, not designed.** Bloodthief keeps skips needing more skill than the intended route and patches trivial or harmful ones (verified, [devlog](https://www.youtube.com/watch?v=4WMusTf6m40)). Neon White added shortcuts late (verified, [Vice](https://www.vice.com/en/article/neon-whites-developers-being-too-good-at-their-own-game-caused-real-problems)).
3. **"Skate park" means chainable features, not ramps** (verified, [devlog](https://www.youtube.com/watch?v=4WMusTf6m40)). In Lyghtfoot a flush wall turns speed into height and a descending roof turns height into slide speed (inferred).
4. **Titanfall shares space by sharing surfaces.** Novices use the whole wall run; experts skip it with speed or leave at ends and corners (verified, [TF2SR glossary](https://tf2sr.github.io/TF2SR-Wiki/docs/knowledge-base/glossary/TITANFALL%202%20Speedrun%20Glossary)). Lyghtfoot's ≈18 m wall run matches Titanfall multiplayer's ≈18.7 m (inferred, [file dump](https://github.com/Syampuuh/Titanfall2)); no Titanfall map dimensions were published (not found).
5. **Timers carry most of this structure:** medals, shortcut value, hints, checkpoints, kill gates, teaching order. Without one, a chord pays in access and unbroken speed (inferred).
6. **Recommendation:** build graded twins, an easy and a hard way through one space in sight of each other, across the city's natural folds (inferred).

**Corrections to earlier reports**
- Titanfall wall run ≈18.7 m MP / ≈15.1 m SP (1.75 s × 420 / 340 u/s) replaces ≈24 m in movement-references.md §C2 (inferred, [file dump](https://github.com/Syampuuh/Titanfall2)).
- Bloodthief's importer is func_godot, formerly Qodot (verified, [devlog](https://www.youtube.com/watch?v=BtexfEcmdts)); §A6 said unnamed.
- Ultrakill's unit may be ≈0.35 m ("six Strays tall" ≈ 30 u) (inferred, low confidence, [wiki](https://ultrakill.wiki.gg/wiki/Movement)), which removes §C4.3's walk/dash match for reading Bloodthief speeds as m/s.
- Neon White: Vice puts the designed shortcut at Ace (Gold unlocks the hint); TheGamer puts it at Gold. Prefer Vice, which gives the developers' rules (verified, [Vice](https://www.vice.com/en/article/neon-whites-developers-being-too-good-at-their-own-game-caused-real-problems); [TheGamer](https://www.thegamer.com/neon-white-ben-esposito-interview/)).

## 1. Bloodthief folds big boxes and runners cut across

**Geometry.** Levels are hand-built TrenchBroom brushes, 32 TB = 1 u (verified, [tutorial](https://www.youtube.com/watch?v=09mth4fUaH0)), on a working grid of about 8–16 TB (inferred). The developer's Time Tomb map (level 2-4, linked from the [official mapping guide](https://blargis.github.io/bloodthief_docs/mapping-guide/)), measured, has a 30 u corridor, 12.5 × 14.5 u doors, a 21 u runway, a 24.5 u lava gap, a 12.75 u landing whose four knights open the next door, and walkable ramps of only 8.9–24° (verified, [Time Tomb .map](https://drive.google.com/file/d/1ug1_SbQ-79RKrOdk9USPT0Q1SCSGNpa7/view)). At ~30 u/s cruise the gap takes ~0.8 s, a Lyghtfoot jump's airtime (inferred).

**Pacing.** Stitched "gameplay gardens" felt procedural to testers, so keys and locked doors added routes (verified, [devlog](https://www.youtube.com/watch?v=xKxiOsXC1m0)). That refines §A4's "one route". Linear choke points teach one concept alone, in a rhythm likened to "a snake that ate a bunch of rats"; Doom Chapel failed with half its ~80 concepts untaught (verified, same). Later difficulty is smaller or farther platforms (verified, [devlog](https://www.youtube.com/watch?v=5oyaHqiKhSU)).

**Shortcuts.** Most of the tutorial's faster routes were accidents (verified, [devlog](https://www.youtube.com/watch?v=iSZ4_1ZMIJc)). Good out-of-bounds skips became inbounds when the boundary moved back (verified, [devlog](https://www.youtube.com/watch?v=4WMusTf6m40)). The one authored kind is the "inverse shortcut": a staircase beside a ledge otherwise reached by air-dashing a knight, so the dash feels rebellious and teaches that skipping is allowed (verified, same).

| Level | Obvious line | Fast line | Dev / inbounds WR / any% WR |
|---|---|---|---|
| 1-1 | snake through building rows | near-straight gap, later one slam vault | 38 / 22.4 / 11.7 s |
| 1-2 | spiral inward | over a row of buildings | 20 / 14.7 / 6.2 s |
| 1-5 | cross hub, two key arms | up a ledge, back in by a rear window | 38 / 36.8 / 12.1 s |
| 1-6 | winding corridors | out a window, along outer walls | 77 / 76.2 / 17.5 s |

Routes are demo-era (verified, [history video](https://www.youtube.com/watch?v=uSICevFOhy4)); times (verified, [leaderboard](https://bloodthiefgame.com/levels)). Every skip starts from a ledge, wall, pillar or window (inferred).

## 2. A skate park is a field of lines; walls are Lyghtfoot's quarter pipes

"I like to think of my levels like a skate park" (5:12): the analogy is about finding lines, where the best are unintended. A favourite run chains six moves, each needing one feature: enemy, blood, wall, straightaway, ledge, explosive arrows (verified, [devlog](https://www.youtube.com/watch?v=4WMusTf6m40)). Time Tomb has no quarter-pipe shapes (inferred from the ramps).

Park designers weigh ramp height against spacing and warn against cramming (verified, [Landscape Architect](https://landscapearchitect.com/landscape-articles/the-pros-open-up-about-skatepark-design)). They put graded versions side by side, a roll-over mound beside a table-top, and beginner zones beside advanced ones so beginners watch (verified, [Sport NZ](https://sportnz.org.nz/media/b1gjnvoy/250912_24914_skatepark-planning-and-design-guide.pdf)). Flat bottom buys recovery (verified, [Wikipedia](https://en.wikipedia.org/wiki/Skatepark)).

| Skate shape | Lyghtfoot shape (inferred) | Move |
|---|---|---|
| Kicker, step-up | pitched roof (≤60°) to a ridge | slope speed adds to the jump |
| Roll-in | descending roof | downhill slide gains speed |
| Wall ride | flat facade ≈18 m (one full run) | wall run |
| Ledge | parapet 0.45–1.4 m | vault |
| Quarter pipe | flush wall | run-up turns speed into 0.9–2.7 m extra height |
| Bowl | courtyard of flat faces | wall run to wall run |

Skate transitions hand speed back; Lyghtfoot's uphill wears it away, so height is the city's speed store (inferred).

## 3. Neon White goes around first and across later

The main path rarely needs a card swap, the obvious path scores poorly, and some levels grew from a planned shortcut (verified, [Esposito](https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity)). Every card needs an obvious use, a longer gap signals that two dashes are needed, and readability came from removals (verified, [Game Informer](https://gameinformer.com/feature/2022/11/25/how-a-neon-white-level-is-made)).

| Medal ([Vice](https://www.vice.com/en/article/neon-whites-developers-being-too-good-at-their-own-game-caused-real-problems), verified) | Line | Geometry (inferred from the examples below) |
|---|---|---|
| Silver / Gold | intended path, some / no mistakes | around: stairs, courtyards, channels, rooms behind red doors |
| Ace | designed shortcut | one chord: side gap, window beside the red door, upper path |
| Red (Esposito's best), leaderboard | more optimisation | more chords: dashes spent elsewhere, distant shots, enemy-face launches |

Godspeed spends the same dash on a different gap, saving about a third; Thrasher leaves by the window beside the red door; Distinguish joins lower and upper paths with one double jump; Hanging Gardens lands above the exit (verified, TheGamer guides: [1](https://www.thegamer.com/neon-white-every-episode-2-killer-inside-shortcut-location-guide/), [2](https://www.thegamer.com/neon-white-every-mission-6-covenant-shortcut-location-guide/)). About half of ~20 guide shortcuts are gaps (inferred).

Visible did not mean recognised: a reviewer found one shortcut unaided in 15 hours, and late hint placement became a crisis (verified, [Vice](https://www.vice.com/en/article/neon-whites-developers-being-too-good-at-their-own-game-caused-real-problems)). Assembling separately built encounters created shortcuts (verified, [Esposito](https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity)).

## 4. Titanfall shares space by sharing surfaces

The Gauntlet teaches moves singly, then combines them under a 2:00 gate (verified, [wiki](https://titanfall.wiki.gg/The_Pilot%27s_Gauntlet)); the record is 9.6 s (verified, [speedrun.com](https://www.speedrun.com/titanfall_2?h=gauntlet&x=xd1797wd)). Runners strafe fast enough to clear the first wall-run gap without the wall, then kick and frag-boost (verified, [TF2SR](https://tf2sr.github.io/TF2SR-Wiki/docs/tutorials/any-percent/gauntlet)). Named tech clusters at wall ends, corners, slopes and mantles (verified, [glossary](https://tf2sr.github.io/TF2SR-Wiki/docs/knowledge-base/glossary/TITANFALL%202%20Speedrun%20Glossary)).

Multiplayer aimed for left/middle/right lanes, defined routes and a "3D swiss cheese" of vertical openings (verified, [Shacknews](https://www.shacknews.com/article/96446/titanfall-2-game-director-on-a-slower-paced-multiplayer)); some maps centre on chaining wall runs (verified, [GamingBolt](https://gamingbolt.com/titanfall-2-will-have-maps-that-will-heavily-focus-on-chaining-wall-runs)). War Games used arrowed wall-run panels (verified, [PCGamesN](https://pcgamesn.com/theres-titanfall-dlc-map-set-simulated-world-smooth-clean-and-abstract-parkour-playground)), markers Lyghtfoot cannot use.

**Action blocks** (verified, [Dionne, GDC 2018](https://www.youtube.com/watch?v=CkHGuHd9BgU)): one designer, days to a week, one skill test, played by a stranger at a weekly show-and-tell; ~200 by ship. They formed a library: the level doc left blanks like "crosses the chasm on ___ moving terrain panels". Only one block became a whole level. "Action blocks are not level design" echoes Bloodthief's procedural gardens (inferred). The talk gives no dimensions and never mentions slide lanes or novice/expert routes (verified absence). Missions followed a "211" combat/mobility/Titan ratio (verified, [GamesRadar](https://www.gamesradar.com/the-making-of-titanfall-2-how-building-blocks-buddy-robots-and-half-life-led-to-one-of-the-freshest-fps-in-years/)).

## 5. Skill patterns recur; numbers rarely do

| Pattern | Seen in | Sourced numbers | Estimates (inferred) |
|---|---|---|---|
| Chord across a fold | Bloodthief, Neon White, Titanfall | Time Tomb gap 24.5 u, runway 21 u (verified, [map](https://drive.google.com/file/d/1ug1_SbQ-79RKrOdk9USPT0Q1SCSGNpa7/view)) | gap ≈0.8 s at cruise |
| Gap ladder near max jump | KZ jumpstats | longjump 210 "meh" to 250 u "wrecker" (5.33–6.35 m) (verified, [GOKZ](https://raw.githubusercontent.com/KZGlobalTeam/gokz/master/cfg/sourcemod/gokz/gokz-jumpstats-tiers.cfg)); Quake max 5.71 m (verified, [Jokey](https://dondeq2.com/2017/07/29/jokeys-guide-to-quake-level-design/)) | skill lives in the last ~5% of range |
| Wall pair at kick distance | Titanfall, Ultrakill | 3 kicks per airborne spell (verified, [wiki](https://ultrakill.wiki.gg/wiki/Movement)); TF2 kick 205 out / 230 up u/s (verified, [third-party file dump](https://github.com/Syampuuh/Titanfall2)) | TF2 level hop ≈4.0 m MP, 4.3 m SP |
| Wall-run lane | Titanfall | 1.75 s; cap 420 / 340 u/s (verified, [file dump](https://github.com/Syampuuh/Titanfall2)) | 18.7 / 15.1 m |
| Slope into a jump | Bloodthief, Titanfall slant boost | ramps 8.9–24° (verified, [map](https://drive.google.com/file/d/1ug1_SbQ-79RKrOdk9USPT0Q1SCSGNpa7/view)) | — |
| Spacing tuned to one tech | Ultrakill 4-2 slide-hop platforms (verified, [ITBS](https://intothebluesky.com/2021/10/05/follow-up-interview-with-hakita/)) | none | — |
| Visible prize, hard access | Bloodthief secret needing a max-speed slide jump (verified, [devlog](https://www.youtube.com/watch?v=TpF82Il-kXI)) | none | — |

## 6. Timers carry most of the structure

| Needs a course or timer | Evidence | In an open sandbox (inferred) |
|---|---|---|
| Medal times from a designer run | Ultrakill S-rank: 4:00 run → ~4:40 (verified, [ITBS](https://intothebluesky.com/2021/10/05/follow-up-interview-with-hakita/)) | none |
| Shortcuts valued in seconds; medal-gated hints | Neon White (verified, [Vice](https://www.vice.com/en/article/neon-whites-developers-being-too-good-at-their-own-game-caused-real-problems)) | pays in access and kept speed |
| Teaching order | Bloodthief concept graph (verified, [devlog](https://www.youtube.com/watch?v=xKxiOsXC1m0)) | arrival order unknown; each piece teaches itself |
| Kill gates | Time Tomb knights (verified, [map](https://drive.google.com/file/d/1ug1_SbQ-79RKrOdk9USPT0Q1SCSGNpa7/view)); every demon must die (verified, [Kotaku](https://kotaku.com/neon-white-shortcuts-secrets-fps-anime-goty-2022-indie-1849114139)) | no enemies |
| Forward-only readability | Ghostrunner: no U-turns, exits in view, yellow path (verified, [Shacknews](https://www.shacknews.com/article/118607/ghostrunner-hands-on-preview-neuromancer-meets-hotline-miami)) | no single "next" |
| Checkpoints, instant restart | Bloodthief ([devlog](https://www.youtube.com/watch?v=4WMusTf6m40)), Ghostrunner ([Inverse](https://www.inverse.com/gaming/ghostrunner-interview-cyberpunk-hotline-miami)) (verified) | retry by walking back; keep pieces short |
| Out of bounds as a category | Bloodthief Any% vs Inbounds (verified, [speedrun.com](https://www.speedrun.com/api/v1/games/9doxjr3d/categories)) | boundaries are built; anything reachable is city |

Open-world trials suffered from travel between challenges, slow retries and false shortcuts (verified, [Digital Trends](https://digitaltrends.com/gaming/ghostrunner-2-review-xbox); reported, [PC Gamer](https://www.pcgamer.com/neon-white-achieved-in-60-seconds-what-dying-light-2-couldnt-in-60-hours)). Courseless goals came from self-set targets plus replay tools (verified, [Jenkem](https://www.jenkemmag.com/home/2018/06/22/is-session-the-new-skateboarding-game-weve-been-waiting-for/)) and named spots the game recognises (reported, [PowerPyx](https://www.powerpyx.com/tony-hawks-pro-skater-1-2-gap-locations-all-gaps/)); both are optional for Lyghtfoot.

## What this means for Lyghtfoot

All dimensions are inferred. Base arithmetic: gravity ≈21.25 m/s² (2 × 1.7 ÷ 0.4²), take-off 8.5 m/s; run jump 0.8 s × 9 ≈ 7.2 m; slide-jump 0.8 s × 12.5 (9 + 3.5) ≈ 10 m; stopping ≈22.5 m/s² (9 m/s in 0.4 s), so run-out ≈ v² ÷ 45. Body width is not in the docs; 0.6 m assumed.

1. **Chord over a bend.** Roofs across the inside of a bending street. *Rewards* the slide-jump; *newcomers* walk the bend and climb the far side. *Size:* ≤5 m for anyone; 8.5–9 m slide-only (above 7.2, below 10). Avoid 6.5–8.5 m without a catch wall; near misses read badly (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)). Run-out ≥3.5 m.
2. **One-way drop chord.** A gap onto a roof one storey lower. *Rewards* committing downhill. *Size:* 3 m down lands up to ≈9.6 m out (fall ≈1.07 s × 9); 3 m up catches only to ≈6.4 m (feet must reach 0.7 m: ≈0.71 s × 9). A 7.5–9 m street between them is one-way.
3. **Catch wall.** A flush face beyond a long level gap; Bloodthief added its ledge climb because falling just short maddened players (verified, [devlog](https://www.youtube.com/watch?v=4WMusTf6m40)). *Rewards* landing on top; *newcomers* catch, and the pull-up returns their speed. *Size:* level gaps to ≈9.1 m (2.3 m below take-off after ≈1.01 s × 9).
4. **Roll-in to a long gap.** A descending roof ending in a flat lip at a principal street. *Rewards* holding the slide and timing the lip; *newcomers* drop to the street. *Size:* speed grows with height lost: 3.4 m lifts 12.5 to ≈17.3 m/s (√(12.5² + 2 × 21.25 × 3.4)), clearing ≈13.9 m. Flatten the last 2–3 m; run-out ≥7 m. Assumes slide gravity 21.25, negligible friction.
5. **Kicker roof.** A 35° pitch up to a ridge, a higher ledge beyond. *Rewards* jumping at the ridge; *newcomers* take a stacked climb beside it. *Size:* 6.4 × sin 35° ≈ 3.7 m/s upward, take-off ≈12.2 m/s, peak ≈3.5 m (12.2² ÷ 42.5) against 1.7 m flat; tops ≤5.8 m above the ridge with a pull-up. Assumes the full slope speed adds.
6. **Three-line lane.** Two flush, flat facing walls. *Newcomers* walk the floor or tap jump standing (the buffer climbs). *Skilled players* kick upward while keeping forward speed, exiting onto an end roof; *experts* zig-zag on wall runs. *Size:* per kick t = (spacing − 0.6) ÷ 6.5, gain 7.5t − 10.6t²: 3 m ≈1.3 m, 4 m ≈1.0 m, 5 m ≈0.2 m. At 9 m/s a kick carries 3.3–4.7 m forward, so jump plus 4 kicks rises ≈5.7–6.9 m over ≈13–19 m. Assumes a kick sets vertical speed to 7.5 m/s. Zig-zag needs the unspecified jump-off; if it equals the kick, faces ≈4.6 m (6.5 × 0.71 s) less body apart. Build 3.5–4 m.
7. **Wall-run gap with a skip.** A flat face beside an 11–13 m gap. *Newcomers* take the street, *intermediates* wall-run, *experts* skip the wall from a roll-in. *Size:* face 16–18 m (1.75 s × 10.5 ≈ 18.4), starting on the near roof; gap above 10 m, below 13.9 m.
8. **Inverse-shortcut wall.** *Rewards* a full-speed run-up; *newcomers* take a stacked climb in plain sight beside it. *Size:* top 5.5–6.2 m (above 4.9 standing, below 6.7 at speed); twin: a 2.5–3 m step, then ≈3 m (each ≤4.0).
9. **Window beside the door.** Beside each breakable door, an opening a moving player passes without stopping, and an exit onto a lower roof. *Size:* sill 0.9–1.3 m to vault (0.45–1.4) or ≤2.3 m to pull up; opening taller than the player box (not in the docs).
10. **Seen-early perch.** A high place visible from a common route, reached by a hard line (items 1, 5, 8) from the front and a long easy line from behind. *Size:* ≥7 m above adjacent ground, beyond direct reach (6.7).
11. **Rhythm roofline.** Low roofs or stalls spaced to one jump, after Ultrakill 4-2. *Rewards* jumping on each landing (the 0.15 s buffer keeps all speed); *newcomers* stop on each top. *Size:* gaps 4–4.5 m, tops 2.5–3 m, cycle ≈7 m ≈ one jump; tops exceed the 1.8 m stop.
12. **Courtyard bowl.** A square ringed by flat faces. *Rewards* circling at height, wall to wall (a new wall resets the same-wall rule); *newcomers* cross the floor. *Size:* sides ≤18 m. Items 6 and 12 assume a wall run can start mid-air, which the docs do not say.

Prototype each alone, action-block style, tested on a newcomer without markers (inferred).

## Gaps

- Not found: Neon White leaderboard-only routes; Titanfall layouts with dimensions; numbers in Dionne's talk; chimney widths or wall-run lane lengths in any game.
- Bloodthief: hull, jump and gravity unpublished; only map 2-4 measured; Sandbox layout not found; Workshop needs sign-in.
- Blocked: speedrun.com guides, several Ghostrunner interviews, Prima on Dionne.
- Lyghtfoot unknowns: wall-run jump-off impulse, body width, whether downhill speed reduces a jump, fall rules.
