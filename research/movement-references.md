# Bloodthief's kit transfers; its structure does not

## Summary

**Conclusion:** borrow Bloodthief's movement economy, not its level structure. Set the cruise speed to what 40 m of fog lets a player read, make every surface obey one visible rule, and build movement collision from TrenchBroom brushes traced by your own Quake-style controller.

1. Bloodthief's flow is the rehearsed kind: three acts of ten short, linear, timed courses (dev times mostly 0:30–0:50), a near-instant hold-R restart, medals, ghosts, and one route on most levels (verified, [LB levels](https://bloodthiefgame.com/levels), [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154); reported, [Sheet](https://docs.google.com/spreadsheets/d/1HdAnAZaL4W4uIpMkvH7w3az-70uQCw1-ZU3z57yp8dk), [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review)). In an open map, the equivalent is a network of learnable lines, not a large map (inferred).
2. Fog caps useful speed. 40 m gives ~3 s of look-ahead at Titanfall's ~13.4 m/s, but only ~1.3 s at Bloodthief's ~30 cruise and ~0.8 s at its 50 air dash, if its units are m/s (inferred; [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right), [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)). Players can improvise at a readable cruise speed; bursts belong on known lines.
3. Improvised flow needs consistency in both directions. Dying Light made everything that looked climbable climbable, but disabled side wall-runs because the city could not support them everywhere. DICE found that jumps at the edge of range were unreadable, and advised locking metrics early (verified, [Kulon 2022](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system), [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)).
4. Readability has to come from close range. Fog hides the distant towers and landmarks that Arkane, Nintendo, DICE and Ghostrunner relied on (inferred). With Runner's Vision off, a reviewer called Catalyst a chore, and another found walls and doorways hard to tell apart (verified, [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review), [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684)).
5. Map mastery needs a way to practise routes without markers: timed point-to-point runs, opt-in ghosts and an instant restart. Reviewers called Catalyst's open city sterile and repetitive but praised its time trials (verified, [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review), [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684)).
6. Don't force players to stop and fight. Bloodthief's most repeated complaint is the combat arenas from chapter 2 (inferred from reviews), and a reviewer named Catalyst's three enclosed fights its worst parts (verified, [Steam reviews](https://steamcommunity.com/app/2533600/reviews/?browsefilter=toprated), [PC Gamer](https://www.pcgamer.com/mirrors-edge-catalyst-review/)). Bloodthief's homing air dash, where a kill leaves you at speed 50 and refills blood, is the model for a sword that helps movement (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)).
7. Collision: make convex brushes the only data used for movement collision, and sweep against them Quake 3-style with your own fixed-step move-and-slide. Use three-mesh-bvh only for queries that don't drive movement, if at all (inferred, medium confidence; §E7).
8. Run physics at a fixed 1/120 s step and interpolate rendering. A discrete push-out solver needs ≥143 Hz at 50 m/s, so sweep instead of substepping (inferred; [Fiedler](https://gafferongames.com/post/fix_your_timestep/)).
9. Avoid Rapier's character controller (~1.17 MB gz WASM, plus an open 2026 bug that drops a tick of motion on flat ground) and three.js Octree (players walk through walls) (verified, [rapier#1068](https://github.com/dimforge/rapier/issues/1068), [three.js#21921](https://github.com/mrdoob/three.js/issues/21921)).
10. No maintained three.js .map loader exists. Write a Node .map → .glb + collision compiler (your equivalent of func_godot), and prebuild BVHs and collision data, because GitHub Pages can't set COOP/COEP headers (verified, [LDB TrenchBroom](https://book.leveldesignbook.com/appendix/tools/trenchbroom); reported, [GitHub #13309](https://github.com/orgs/community/discussions/13309)).

## Conventions

- **Tags:** (verified) = a researcher read the source; (reported) = secondhand; (inferred) = reasoning. Tags are carried over from the notes and never upgraded.
- **Quake/Source units:** 1 unit ≈ 1 inch (0.0254 m) is a convention, not an engine fact (reported, [Apex wiki](https://apexlegends.wiki.gg/wiki/Movement)). Valve calls its units loosely ~1 inch, 0.75 inch or 2–3 cm, with the scale set by content (reported, [VDC](https://developer.valvesoftware.com/wiki/Unit_scales)).
- **Bloodthief units:** its speed numbers come from one player guide that gives no units. Treating them as Godot units/s ≈ m/s is an assumption (inferred).
- **Other units:** Ultrakill values are Unity units/s. All metric conversions are arithmetic (inferred).

---

## A. Bloodthief: a Quake-lineage kit wired to a blood economy, sold as short rehearsed runs

**Conclusion.** Bloodthief is Quake-style bhop movement plus five additions: a blood-metered slide, a homing lock-on air dash, a ground slam with many uses, a wall run and wall jump, and a vault that releases banked speed. Speed comes in tiers: slide friction holds cruise at ~30, and bursts reach 50–80 before decaying back. The game is a set of short linear timed courses with instant restart, medals, ghosts and leaderboards, built in Godot 4 with TrenchBroom. The Godot importer is never named.

### A1. Movement kit: friction holds cruise near 30, and every higher tier is a decaying burst

Every speed figure below comes from one player guide written for v1.1+ (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)). The developer has published no constants: gravity, jump height, accel/friction, coyote time and buffering were all not found.

| Move | Trigger | Gains / keeps speed | Costs / loses | Source |
|---|---|---|---|---|
| Walk, ground strafe | WASD; W+A then W+D while turning | walk 15, back 7.5; strafing on the ground raises it to 18–19 | — | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)) |
| Circle jump | strafe ~90° on the ground, then jump | ~21 on the first jump; the guide's recommended bhop start | — | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)) |
| Jump / crouch-jump | jump; crouch + jump | crouch-jump goes higher, and landing into a crouch at low speed gives a small bump; jumping up a slope gives extra height | — | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); slope (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Bhop | jump on landing; needs a split second of ground contact | crouch-hop forward → ~30 soft cap; strafe-turn on each landing → ~40, then gains stop | friction if grounded too long | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)) |
| Air control | hold a direction | adds velocity in that direction; a per-weapon stat, raised for many weapons in 1.0.8–1.1.0 | low base value drew criticism | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); (verified, [P1.0.8](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811772772645551), [P1.0.9](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1813041031217977), [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393)) |
| Slide | hold slide; with no blood it becomes a crouch | start boost, so spamming slide reaches 30; landing into a slide gives a bump; downhill adds speed; a smooth turn briefly raises speed; exit speed = entry speed; slide jump is higher | constant blood drain; no friction below 30, rapid friction above 30 back to 30; steered by mouse only; landing without slide held loses a lot | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)) |
| Wall run | touch a wall at an angle (not looking straight at it or away from it); being very close counts as touching | keeps upward momentum, slows the fall | duration and speed cap not found | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); slower wall-run fall (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Wall jump | its own bind | sets vertical speed to a fixed value, so it can cut a rising jump short; adds a horizontal impulse perpendicular to your view, toward the side you look along the wall; looking into the wall angles it forward, so chains build speed | 6 free per airborne spell, then 1 blood each; with no blood you slide down the wall (Jul 2024, may have changed) | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); budget (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Air dash | right click; locks onto an enemy (reticle grey → white → red, 1–2 s; longer for big enemies); fires on lock if held | sets speed to 50; invincible; landing into a slide keeps 50, which then decays to 30; dashing to a grounded enemy while holding slide sets 50 instantly | costs blood (more on big enemies); can't dash directly out of a slide | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522), [Steam thread](https://steamcommunity.com/app/2533600/discussions/0/599643863737522329/)); blood indicator, FOV kick, gibs (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)); big-enemy charge (verified, [P1.0.9](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1813041031217977)) |
| Ground slam | quick tap (default); holding drops you sooner; a *Keep Momentum* variant exists, unbound by default | slam bounce: jump right after landing for a very high jump that keeps much horizontal speed (~2× height on an upslope); slam-slide-jump: jump ~1 frame after landing for ~60 from rest, 80+ chained, decaying frame by frame; landing with slide held turns landing speed into look-direction speed (capped) | holding the slam halts horizontal momentum | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); bind (verified, [P1.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1825093633195272)) |
| Ledge climb / vault | hold W at a ledge; press jump during the climb | vault = a burst based on the highest speed since you last touched ground or air-dashed, in any look direction | the climb itself moves at a slow fixed speed | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); ledge reliability fix (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Crossbow | pickup with a set arrow count | explosive arrows push you horizontally; blood-tether arrows become air-dash targets, even mid-air; parrying your own arrows gives speed | limited arrows | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); entity (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)) |
| Level entities | authored | launchpads (bounce force, overwrite velocity); blood areas (speed boost + refill); magnet areas; per-brush friction multiplier and chain speed; SUPER_SPEED and UNLIMITED_BLOOD powerups | lava and damage areas kill instantly | (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)) |
| Grapple | — | none in the official entity list | — | (verified absence, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)) |

**Speed tiers.** Walk 15 → ground strafe 18–19 → circle jump ~21 → slide/crouch-hop soft cap ~30 → strafe-bhop ~40 → air dash 50 → slam-slide-jump ~60 (80+ chained). No hard global cap is documented (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)). The design reading (inferred):
- Friction above 30 makes 30 the cruise ceiling.
- Every higher tier is a discrete burst that decays unless you chain it.
- The vault's memory of peak speed means hitting a wall doesn't cost the run its speed. It costs one float, reset on ground contact or air dash.

**Community tech vs intended.** The developer keeps player-found shortcuts that are rewarding, consistent and not overpowered. He removes ones that are trivial to find or immersion-breaking, and accepts hard-to-find out-of-bounds routes (verified, [Tactical Reload](https://www.tactical-reload.com/interviews/bloodthief-interview)). The post-game Stone Realm levels teach speedrun tech: SR-1 is built on slam-slide-jumps and SR-3 on slam vaults (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379), [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)). That suggests community-found tech was later adopted as intended (inferred). Only reaching the finish is mandatory; kills, checkpoints and keys can all be skipped (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)).

**Fixes this project will also face.** The patch notes show the developer fixing:
- air control that was lower below 90 fps, and cutting the physics tick from 90 to 60 Hz (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154));
- slide/stand jitter on slopes (verified, [P0.5.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1802261838701568));
- wall-jumping on lava waterfalls and extreme slam-bounce heights (verified, [P1.0.8](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811772772645551));
- dashing through lava (verified, [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393)).

### A2. Sword integration: the kill is the propulsion

The store pitch says blood from undead foes fuels your abilities and propels you to high speed, with movement and combat intertwined (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)). The press release lists sword swipes and kicks, and says drinking blood increases speed (verified, [press release](https://www.gamespress.com/Ultra-Fast-Hack-n-Slash-Runner-Bloodthief-Launches-on-PC)).

| Action | Movement / resource effect | Source |
|---|---|---|
| Air dash into an enemy | kills with gibs and leaves you at speed 50; you are invincible during the dash | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Parry | reflects most attacks for a short window; a parry-kill gives **2× blood**; a melee parry deals 2 swings of damage; an arrow parry kills instantly; a successful parry resets the cooldown, so volleys can be chain-parried; parry is free; a perfect arrow parry launches you away (the guide calls it janky) | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); made easier (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) |
| Slide into barrels or knights | kicks them into enemies or lava | (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379)) |
| SLIDE_TO_KILL powerup | its existence implies a normal slide kick doesn't kill | (verified entity, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/); implication inferred) |
| Ground slam | area damage plus knockback | (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)) |
| Basic swing | a single key; one reviewer says to just spam it. **Effect on momentum: not found** | (reported, [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review)) |
| Weapons as movement mods | per-weapon air control; Dawnblade starts with 2 blood; Life Harvester's dash costs 0.3 blood; Toothpick affects slam-bounce height; Blood Sapper turns blood into explosive arrows but makes air dash cost more | (verified, [P1.0.8](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811772772645551), [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393), [LB](https://bloodthiefgame.com/weapons/blood_sapper)) |
| Combat pace tied to your speed | the boss moves faster if you move faster; enemy waves advance faster if you clear the last one quickly | (verified, [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393), [P1.0.9](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1813041031217977)) |

Enemies double as traversal nodes:
- Level 1-1 has a section chaining 5 air dashes from enemy to enemy (reported, [secret-levels guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3675908959)).
- Mappers can give enemies a NO_AIR_DASH shield, which breaks such chains (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)).
- Killing from range can leave you without blood and softlock you, and kills don't always register clearly (reported, [Cubed3](https://www.cubed3.com/games/reviews/pc/bloodthief)).

The refuel works as a net economy rather than an explicit refund: the dash spends blood and the kill returns it (inferred). Flow breaks where enemies are obstacles rather than anchors (inferred; see A5).

### A3. Blood is health, fuel and speed at once

| Gains | Spends | At zero |
|---|---|---|
| kills; parry-kills at 2×; blood vials (vt_health_pickup); blood areas (fill fast and speed you up); UNLIMITED_BLOOD powerup | slide (continuous drain); air dash (per dash, more on big enemies; 0.3 on Life Harvester); wall jumps beyond 6 per airborne spell (1 each, Jul 2024) | slide becomes crouch; the paid moves stop; one hit kills |

Sources: (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/), [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154), [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393)); (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522), [Subhumanzoids](https://subhumanzoids.com/2025/10/03/bloodthief-review/)).

Other behaviour:
- The meter drains constantly (reported, [Subhumanzoids](https://subhumanzoids.com/2025/10/03/bloodthief-review/)).
- While you have blood, a hit drains it instead of killing you. Usually there is enough blood that it needs little management (reported, [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review)).
- Each level starts with no blood (reported, [Impulse Gamer](https://www.impulsegamer.com/bloodthief-review/)).
- Most levels put blood, a slope or walls near the start to get you up to speed (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)).
- Speedrunners run a Bloodless% category (reported, search snippet; [speedrun.com](https://www.speedrun.com/ru-RU/Bloodthief/resources) returned 403).

**Not found:** maximum capacity, drain rate, slide drain rate, blood per kill, default dash cost.

Constant drain plus health-as-fuel makes hoarding impossible and pushes a kill → dash → slide rhythm (inferred).

### A4. Level structure: 30 short linear courses, timed, medalled, instantly restartable

**Counts (inconsistency resolved).**
- The store says 30 main levels plus secret/extra levels (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)).
- The developer's launch post and the press release say 31 main-story levels (verified, [Launch-1](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811138915493288), [press release](https://www.gamespress.com/Ultra-Fast-Hack-n-Slash-Runner-Bloodthief-Launches-on-PC)).
- The leaderboard site lists 37 levels: acts 1-1…3-10 (30), plus an *Off the Path* group of S-1, S-2, SR-1…3, B (boss) and Sandbox (verified, [LB levels](https://bloodthiefgame.com/levels)).

So 30 = the three acts and 37 = everything (inferred). 31 most likely adds the boss, but the site files B under Off the Path, so which level is the 31st is **unconfirmed** (inferred). Weapon counts disagree in the same way: 20 (store), "over 20" (developer), 19 (leaderboard site) (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/), [Launch-1](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811138915493288), [LB weapons](https://bloodthiefgame.com/weapons)).

**Shape.** Levels are linear, with branching paths and shortcuts (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)).
- **Process:** the developer compares levels to skate parks and treats finding shortcuts as core play. He starts from a mechanic to teach, blocks out scenarios, ties a few into a level, playtests with friends, iterates, then polishes (verified, [Tactical Reload](https://www.tactical-reload.com/interviews/bloodthief-interview)).
- **One mechanic per level:** internal level slugs name the mechanic each level introduces, e.g. jumppadtutorial, shieldintro, slidetut (verified, [LB levels](https://bloodthiefgame.com/levels)).
- **Routes and arenas:** most levels have one route (reported, [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review)). From chapter 2 on, more levels have seemingly unskippable arenas (verified that the review says so, [Steam reviews](https://steamcommunity.com/app/2533600/reviews/?browsefilter=toprated)).

**Lengths, medals, records.** God Killer (dev) times run from 12.48 s (1-3) to 3:07 (B), with most levels between 0:30 and 0:50 (reported, [Sheet](https://docs.google.com/spreadsheets/d/1HdAnAZaL4W4uIpMkvH7w3az-70uQCw1-ZU3z57yp8dk)). The medal ladder is Dung (finish) < Bone < Blood < Hex < God Killer (secret; beat the dev time) (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379), [Cubed3](https://www.cubed3.com/games/reviews/pc/bloodthief)). Leaderboard figures, read 2026-12-30 (live, will drift):

| Level | GK (dev) | Hex | Blood | Bone | WR | Median | WR / GK (inferred) |
|---|---|---|---|---|---|---|---|
| [1-1](https://bloodthiefgame.com/levels/tutorialpart1) | 0:38 | 0:45 | 1:05 | 1:35 | 11.733 s | 61.9 s | 31% |
| [1-2](https://bloodthiefgame.com/levels/tutorialpart2) | 0:20 | 0:36 | 0:45 | 1:00 | 6.156 s | 42.5 s | 31% |
| [1-10](https://bloodthiefgame.com/levels/doomchapel) | 2:17.12 | 2:37 | 2:45 | 3:20 | 24.767 s | 304 s | 18% |
| [B](https://bloodthiefgame.com/levels/stonegodfight) | 3:07 | 3:30 | 3:50 | 5:00 | 1:35.654 | 401 s | 51% |

All figures (verified, LB pages linked); the last column is arithmetic.

Consistency check (inferred):
- **Medal thresholds vs the Sheet:** the God Killer thresholds match the Sheet's dev times.
- **1-1 medal shares:** God Killer 13.2%, Hex 14.9%, Blood 27.3%, Bone 14.6% (verified, [LB 1-1](https://bloodthiefgame.com/levels/tutorialpart1)). These sum to 70%, so ~30% of 1-1 clears are Dung only (inferred). The cumulative share at Blood or better is 55%, which puts the 61.9 s median inside the Blood band, so the data agree (inferred).
- **Long levels:** on 1-10 and B the median (304 s, 401 s) is slower than Bone, so the median listed time earns only Dung (inferred). Whether medians are per-player bests is unknown.
- **Typical clear length:** the notes' summary of "1–5 minute" typical clears is off. Medians span 42 s to ~6.7 min (inferred).
- **Medal ratios:** Hex = 1.12–1.8× GK, Blood = 1.2–2.25×, Bone = 1.46–3×. Short levels get looser ratios (inferred).
- **World records vs dev times:** WRs are far below dev times on traversal-heavy levels (1-10: 18%) but only halve the boss (51%). Skips pay most where traversal dominates (inferred).

**Timer, restart, checkpoints, failure cost.**
- The timer starts on the first input or look (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)).
- Quick restart is a hold-R by default, with an Instant Restart option. Restarting from a checkpoint or the start was made ~10× faster, effectively instant (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)).
- A Continue Music on Restarts option was added for players grinding times (verified, [P1.2.1](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1816307528924305)), and each save slot gets a Full Game Run timer (verified, [P1.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1825093633195272)).
- Checkpoints are vt_checkpoint_area entities (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)), placed right before the hardest sections (reported, [Subhumanzoids](https://subhumanzoids.com/2025/10/03/bloodthief-review/)) and skippable (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)).
- Failure therefore costs one short attempt (inferred).

**Leaderboards, ghosts, gating.**
- **Leaderboards:** Steam leaderboards and ghost racing are store features (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)). An Overall Rank board averages your per-level ranks daily (verified, [P1.0.8](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811772772645551)). Per-weapon boards and the web leaderboard arrived in 1.2.5 (verified, [P1.2.5](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1842212951305935)). The site listed 28,529 players and 412,057 runs (verified, [LB](https://bloodthiefgame.com/)).
- **Ghosts:** they unlock after a first clear, by putting collected Eyes into a skull at the level start (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379)).
- **Player level:** a player level, raised by replaying for better times, gates stages (reported, [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review), [Subhumanzoids](https://subhumanzoids.com/2025/10/03/bloodthief-review/)). The Stone Realms need player level 130 plus the Godslayer sword (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379)), and the statue entity is killable only at level 130+ (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)).
- **Not found:** the XP formula, per-level requirements, the Dung threshold, and medal tables beyond the four levels above.

### A5. Reception: movement and the replay loop praised; arenas, air control, wall run and mantle criticised

The store showed Overwhelmingly Positive, 95% of 1,083 reviews (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)). Each reviewer's view below is verified as stated by that reviewer.

| Outlet | Praise | Criticism |
|---|---|---|
| [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review) 8/10 | fluid, empowering, easy to learn and hard to master | any hitch stalls the flow and can force a restart; forgettable combat; replaying for player level is a chore |
| [Cubed3](https://www.cubed3.com/games/reviews/pc/bloodthief) 6/10 | flows when it clicks | wall run sluggish (drains speed and height almost instantly); limited air control makes simple jumps clunky; aimed at Quake-speedrun veterans |
| [Impulse Gamer](https://www.impulsegamer.com/bloodthief-review/) 5/5 | smooth movement, distinct abilities make routing engaging | tutorial placement breaks pacing |
| [Subhumanzoids](https://subhumanzoids.com/2025/10/03/bloodthief-review/) | makes you feel like a minor god once mastered | controls take time; some arenas demand near-constant airtime; level gating frustrates |

**Steam user reviews.** Top-rated reviews say the raw movement drives one-more-run play, but that Quake-style arenas, the heavier combat from chapter 2 and constant snap-aiming hurt the flow. One player says air control was nearly absent until 1.1.0 fixed it. Another says that if you see a route and wonder whether it's possible, it is (verified, [Steam reviews](https://steamcommunity.com/app/2533600/reviews/?browsefilter=toprated)).

**Other feedback.**
- An AI review summary lists the dash lock-on as inconsistent and slow to charge, and mantling as finicky (verified that it says so; low reliability, [Vaporlens](https://vaporlens.app/app/2533600/bloodthief.md)).
- Demo players found the wall runs weird and slow (reported, [Steam thread](https://steamcommunity.com/app/2533600/discussions/0/500576259658504751/)).

**Developer responses:**
- raised air control (verified, [P1.1.0](https://store.steampowered.com/news/app/2533600/view/654835706915455393));
- added a tutorial book on dash charge times (verified, [P1.0.9](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1813041031217977));
- added a Keep Momentum slam bind (verified, [P1.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1825093633195272)).

The developer recommends mouse and keyboard and calls the game very hard on joysticks (verified, [Launch-1](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811138915493288)).

The strongest negative pattern is mandatory combat that stops forward motion. Movement and route discovery are what players love (inferred).

### A6. Engine and toolchain: Godot 4 + TrenchBroom confirmed, importer unnamed

- **Engine:** Godot, chosen when 4.0 had just come out; the developer found Unity heavyweight by comparison (verified, [Tactical Reload](https://www.tactical-reload.com/interviews/bloodthief-interview)). Vulkan by default with a D3D12 option (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)). Physics tick 60 Hz since Jul 2024 (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)). A vt_fmod_sound entity takes an FMOD event GUID (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)), which implies FMOD (inferred).
- **Level authoring:**
  - **Official mapping guide:** it uses TrenchBroom (download link points to v2025.3) with a BloodthiefMapping game config. A map is a .map file plus a same-named _data.json; packs use submaps and next_map links; custom textures arrived in 1.2.4; maps go to the Workshop (verified, [MapGuide](https://blargis.github.io/bloodthief_docs/mapping-guide/)).
  - **Developer statement:** the custom-map setup is the exact set of tools he used for the main game's maps (verified, [Workshop post](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1815580768268565)).
  - **Entity reference:** brush classes are worldspawn, func_geo, func_detail (no occlusion shape) and func_detail_illusionary, plus ~60 vt_* entities. vt_mover accepts either Godot units or TrenchBroom units (verified, [EntRef](https://blargis.github.io/bloodthief_docs/entity-reference/)).
- **Importer:** never named.
  - **func_godot is likely (medium confidence):** the brush classnames and the func_detail-without-occluder behaviour match func_godot's defaults (reported, search snippets, [func_godot FGD guide](https://func-godot.github.io/func_godot_docs/FuncGodot%20Manual/pages/guide_fgd.html)), and the shipped game builds Workshop .map files at runtime (inferred).
  - **Qodot is possible for early development,** since func_godot went public in March 2024 (reported, [EMBYR](https://x.com/EMBYRdev/status/1770569327277711784)).
  - **Player claim:** a player says the maps were imported through an unnamed plugin (reported, [Steam thread](https://steamcommunity.com/app/2533600/discussions/0/599643530220068010/)).
- **Facts:** solo former software engineer; ~2.5 years of development; released 22 Sep 2025 on Windows and Linux, Steam Deck Playable, $19.99 (verified, [press release](https://www.gamespress.com/Ultra-Fast-Hack-n-Slash-Runner-Bloodthief-Launches-on-PC), [Launch](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811138915528398), [Launch-1](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811138915493288)).
- **Devlogs (titles only, not watched):**
  - a 24-min launch devlog with chapters on level design and playtesting (verified metadata, [gamesinprogress](https://www.gamesinprogress.com/indie-game-developers/blargis/i-made-a-game-where-blood-speed));
  - a movement-mechanics devlog (verified title, [YouTube](https://www.youtube.com/watch?v=TpF82Il-kXI));
  - a level-design devlog (reported title, [devlogs.gg](https://devlogs.gg/video/making-game-levels-that-dont-suck)).
- **Not found:** the character-controller implementation (CharacterBody3D or custom, Jolt or Godot Physics, collision shape sizes) and the exact Godot version.

---

## B. Mirror's Edge and Catalyst: a three-button kit, momentum as currency, readability carried by palette

**Conclusion.** Both games resolve a tiny input set into context moves chosen by speed, approach angle and geometry: Up, Down and Turn, with Catalyst adding Shift and the MAG rope. Momentum grows with uninterrupted chaining and is lost to turning, uphill running, mistimed moves and hard landings, but DICE published no numbers. The 2008 game's flow came from embodiment, the small kit and stark colour contrast, and it broke at full stops. Catalyst's open city kept the movement but was criticised as sterile and repetitive.

### B1. Movement kit

The 2008 producer said movement is a few basic context-sensitive controls, with variety coming from how you combine them (verified, [Channon](https://www.gamedeveloper.com/design/the-philosophy-of-faith-a-mirror-s-edge-interview)). DICE's vaults started with fixed metrics and became dynamic, choosing an animation by obstacle height, speed and shape. Wall-runs are triggered dynamically, and the cross-gap grab moved from automatic-while-running to pressing jump in mid-air. Most moves were iterated 5–6 times (verified, [DICE slides](https://www.slideshare.net/DICEStudio/creating-first-person-movement-for-mirrors-edge-3151885)).

Why two buttons: **no primary DICE statement found.** The EA post by the Catalyst lead gameplay designer is offline; a search snippet says the Up button is meant to match the player's instinct at a ledge (reported, [EA](https://www.ea.com/news/movement-in-mirrors-edge-catalyst-the-basics)).

| Move | 2008 | Catalyst (official manual) |
|---|---|---|
| Inputs | Up, Down (coil), 180° turn; a 90° turn off a wall-run (reported, [StrategyWiki](https://strategywiki.org/wiki/Mirror%27s_Edge/Controls)) | Up actions, Down actions, Quickturn, Shift/Combat Shift, light and heavy attack, Disruptor (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)) |
| Run | preserved momentum means faster, farther, higher (reported, [Wikipedia](https://en.wikipedia.org/wiki/Mirror%27s_Edge)) | full speed only on a straight, unimpeded course (verified, manual) |
| Vault | dynamic by height/speed/shape (verified, [DICE slides](https://www.slideshare.net/DICEStudio/creating-first-person-movement-for-mirrors-edge-3151885)) | timed jump; clearing a medium obstacle perfectly adds momentum (verified, manual) |
| Springboard | small object in front of a bigger one (verified, [SDA](https://speeddemosarchive.com/MirrorsEdge.html)) | hold Up toward an obstacle: height at a cost to momentum (verified, manual) |
| Wall run | jumping off a wall-run gains speed, more the more you face the wall (verified, [SDA](https://speeddemosarchive.com/MirrorsEdge.html)) | approach at an angle, press Up just before contact; momentum and direction set the distance; jump out to go farther (verified, manual) |
| Wall climb / turns | sidestep climb reaches higher (verified, SDA) | Up straight at a wall; Quickturn; 90°/180° turns in a wall-run (verified, manual) |
| Coil / slide | coil gives a marginal speed boost (verified, SDA) | coil = hold Down in the air; slide = Down while moving, farther at high momentum (verified, manual) |
| Landing | layered, heavy and skill-roll landings (verified, DICE slides); kicking just before landing lets you run instantly (verified, SDA) | soft landing (hold Down); skill roll keeps much of your momentum on high drops (verified, manual) |
| Environment | pipes, ziplines (reported, Wikipedia) | corner pipes boost momentum; zipline: release before the support or lose all momentum; yellow crash pads; barbed wire can't be climbed (verified, manual) |
| Shift | — | directional dash/dodge; rebuilds momentum after a hard landing (verified, manual) |
| MAG rope | — | swing (you steer velocity), pull-up, pull-down (a complete stop) (verified, manual) |
| Combat | melee + disarm; anything heavier than a pistol blocks jumping and ledge grabs; Reaction Time slow-mo needs momentum (reported, Wikipedia) | light attack maintains Focus Shield, heavy kicks cost it, traversal attacks can't be countered (verified, manual) |
| Gating | none | moves come from missions and upgrade points; Quickturn and coil are named locks (verified, [Kotaku](https://kotaku.com/new-mirror-s-edge-game-locks-some-basic-skills-behind-u-1771223071)); skill roll (reported, [GameSpot](https://www.gamespot.com/articles/mirrors-edge-catalyst-dev-explains-why-abilities-a/1100-6438875/)) |

### B2. Momentum model: speed as a currency spent on height and recovered by rolls

**What Catalyst's manual says (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)).**
- Momentum governs how far and fast you run, jump, wall-run and wall-climb.
- Strafing, turning, moving backwards and running uphill slow you down.
- The longer you keep momentum, the faster you go and the harder you are to stop.
- Gunfire and big drops cost both momentum and Focus Shield.

**Other model facts.**
- In 2008, DICE removed inertia from stopping a sprint because it would irritate players (reported, via [Wikipedia](https://en.wikipedia.org/wiki/Mirror%27s_Edge) citing IGN).
- **Focus Shield:** chaining wall-runs, slides and jumps at top speed builds a meter that blocks bullets, and it decays when you stumble, take damage or stop (verified, manual). Game Informer felt untouchable in the zone, but said combat breaks down once you slow (verified, [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review)).
- **Responsiveness:** Catalyst's design director says the controls had to be more responsive than the first game's, because in nonlinear spaces players change their minds mid-move (verified, [Odeldahl](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)).

| Number | Value | Source |
|---|---|---|
| 2008 top run (side-jump boost) | ~26 km/h (7.2 m/s) | (reported, [fan wiki](https://mirrorsedge.fandom.com/wiki/Speedrunning)) |
| 2008 kick-glitch exploit | ~38 km/h typical; 45+ km/h needed for one Ch. 3 gap | (verified page, community-measured, [SDA](https://speeddemosarchive.com/MirrorsEdge.html)) |
| Rejected camera aim point | ~15 m ahead (called dull) | (verified, [DICE slides](https://www.slideshare.net/DICEStudio/creating-first-person-movement-for-mirrors-edge-3151885)) |
| Acceleration time, Catalyst top speed, jump distances | not found | — |

Every obstacle becomes a speed trade: springboards convert speed to height, vault timing adds speed, rolls and Shift recover it. Focus Shield ties survival to flow (inferred).

### B3. What made 2008 flow work, and what broke it

**Designers.**
- **Pillars and camera:** the pillars included first-person free running and rewarded momentum. Head-mounted mocap looked poor, and early cameras that moved a lot caused motion sickness; the final camera hand-animates the *perception* of movement (verified, [DICE slides](https://www.slideshare.net/DICEStudio/creating-first-person-movement-for-mirrors-edge-3151885), [AWN](https://www.awn.com/vfxworld/mirrors-edge-leap-faith)). Breathing, wind at speed, and footstep and hand sounds carry embodiment (verified, [Halen](https://www.slideshare.net/slideshow/style-and-gameplay-in-the-mirrors-edge/127661765)).
- **Prototyping and choice:** whitebox prototyping proved movement before levels were built. Every level was built with lots of route choice, and DICE chose linear levels over an open world to fit more action (verified, [Channon](https://www.gamedeveloper.com/design/the-philosophy-of-faith-a-mirror-s-edge-interview)).
- **Silli's lessons (GDC Europe 2010, *The Tao of Level Design*):** pushing jumps to the limit for vertigo made affordances unclear and jumps very hard. The fixes were to move unreachable surfaces farther away, put red objects in the path and add ramps at building edges. Variable speeds and move chaining made movement hard to predict, so DICE added unclimbable fences and non-movement volumes. Her takeaway was to lock and test metrics early. Elevators hid streaming (verified, [Silli slides](https://www.slideshare.net/slideshow/e-silli-taome/5039380), [GDC Vault](https://www.gdcvault.com/play/1013686/), [SDA](https://speeddemosarchive.com/MirrorsEdge.html)).

**Critics.**
- **Praise:** IGN called it the best feeling of movement and momentum (reported, via [Wikipedia](https://en.wikipedia.org/wiki/Mirror%27s_Edge)).
- **Flow-breakers:** trial-and-error deaths, Faith's vulnerability to gunfire, and linear, forced paths (reported, [Wikipedia](https://en.wikipedia.org/wiki/Mirror%27s_Edge)). PC Gamer found the early levels best at letting you invent your own route; a 2026 retrospective intro blames the combat and a hand-holding Runner Vision (verified, [PC Gamer](https://www.pcgamer.com/games/action/mirrors-edge-review-2009/)).

Every flow-breaker is a full stop, in a loop that rewards never stopping. Catalyst's answers (Focus Shield, crash pads, Shift, a skill roll that keeps momentum) turn failure into speed loss rather than a stop (inferred).

### B4. Catalyst's open world: same movement, a learned network, criticised as sterile

**How DICE built it (verified, [Odeldahl](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)).**
- The whole city was blocked out early from large primitives, hand-built with multiple routes between locations.
- DICE aimed to remove dead zones that can't be crossed quickly, and rebuilt unreadable or wrongly sized areas from scratch.
- Brightly coloured prefab rulers marked movement rules; automated tests on every check-in caught movement breakage; designers studied player-movement telemetry.
- Free roam between tightly scripted missions was the hard part.

Level designers blackbox gameplay before artists dress it (verified, [80.lv](https://80.lv/articles/the-creation-of-mirrors-edge-catalyst-levels)).

**Reviews.**
- [PC Gamer](https://www.pcgamer.com/mirrors-edge-catalyst-review/) (78): open world the right move; the full 2008 kit unlocks in ~1 h; few MAG latch points; three mandatory enclosed fights are the worst parts; side content is filler (verified).
- [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review) (6.5): sterile, unpopulated, look-alike areas; the same drainpipes and ladders dozens of times (verified).
- [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684): the smaller map serves the game because repeated runs make routes familiar; replaying time trials is as fun as ever (verified).
- **Gating:** the producer says gradual unlocks help mastery and that people didn't use Quickturn much; Kotaku says locking moves the original already had breaks reward logic (verified, [Kotaku](https://kotaku.com/new-mirror-s-edge-game-locks-some-basic-skills-behind-u-1771223071)).

Kotaku's familiarity and Game Informer's repetition are the same mechanism judged differently: route familiarity is the payoff, and repetition is its cost. A larger, foggier city worsens both unless districts are strongly distinct (inferred). The parts critics hated most all force the player off their own route (inferred).

### B5. Readability beyond Runner's Vision

| Technique | Source |
|---|---|
| Scratch marks and footprints on walls at wall-run spots; railings and vents of a set height always interactable; same object type always behaves the same | (verified, [Odeldahl](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)) |
| Move unreachable surfaces away; ramps at edges; unclimbable fences; non-movement volumes | (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)) |
| Tight palette: white geometry, blue shadows, green largely kept out of exteriors; controlling surrounding colours makes a chosen element stand out | (verified, [AWN](https://www.awn.com/vfxworld/mirrors-edge-leap-faith)) |
| Interiors use stronger colours and less white; contrast in light and colour | (verified, [Halen](https://www.slideshare.net/slideshow/style-and-gameplay-in-the-mirrors-edge/127661765)) |
| District colour and material signal location (glossy wealthy districts vs matte concrete old ones); traversal props must be identifiable in every environment | (verified, [80.lv](https://80.lv/articles/the-creation-of-mirrors-edge-catalyst-levels)) |
| Yellow = crash pad; barbed wire = never climbable; the way forward may be behind, below or above | (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)) |
| Destination tower visible in the distance for players finding their own path | (verified, [PC Gamer preview](https://www.pcgamer.com/mirrors-edge-catalyst-looks-like-the-sequel-i-was-hoping-for/)) |
| Early static red marker-posts felt contrived; shipped highlighting is tunable by skill level and fade distance | (verified, [O'Brien](https://www.gamedeveloper.com/design/living-on-the-edge-dice-s-owen-o-brien-speaks)) |
| Silli would rely less on red in a sequel and more on layouts that let players anticipate what's ahead | (verified, [Engadget](https://www.engadget.com/2010-08-17-overheard-gdc-mirrors-edges-odd-go-here-color.html)) |

**Runner's Vision settings and playing without it.**
- **Catalyst settings:** FULL (red objects + ribbon), CLASSIC (red objects only) and OFF. The guide shows one possible path, not necessarily the fastest (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)).
- **2008:** Runner Vision is off on Hard (reported, [TrueAchievements](https://www.trueachievements.com/a28305/pro-runner-achievement)).
- **Without it:** Game Informer says the ribbon kills exploration, but turning it off makes navigation a chore. Kotaku found the red pulse hard to spot, sometimes routed through walls, and some areas made walls and doorways hard to tell apart (verified, [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review), [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684)).

What this means for a fogged city (inferred):
- The near-field tools transfer: consistent heights, scuffs, a reserved accent material, unreachable surfaces clearly out of range, edge lips, a fixed vocabulary for "no", and district materials.
- The far-field tools do not: distant towers and long sightlines.
- A white, low-detail base with the red removed caused the wall-vs-doorway problem. Fog lowers contrast further, so openings and edges need their own value, material or light channel.

### B6. Checkpoints and time trials (short)

- **2008:** death returns you to the last checkpoint (reported, [Wikipedia](https://en.wikipedia.org/wiki/Mirror%27s_Edge)). Time Trial turned a weakness into a strength (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)).
- **Catalyst:** autosave while free running and temporary checkpoints in missions (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)). Kotaku found checkpointing mostly fine, but some failures cost large chunks of progress (verified, [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684)).
- **Catalyst time trials:** Dashes follow red arrows (or a shortcut) and rank you into divisions from Plastic to Red. Players can make their own Time Trials, Beat L.E. markers exist, and Echoes show friends' ghost paths (verified, manual).
- **Name check:** *Runner's Routes* as a feature name was not found.

Ghosts and Echoes are player-made route markers. They teach lines without designer guidance, which is compatible with a no-markers rule if opt-in (inferred).

---

## C. Flow without markers: the improvised/rehearsed split holds, with three refinements

**Conclusion.** Published designer statements support the split between improvised flow (dense, rule-consistent affordances) and rehearsed flow (memorised short lines), with three refinements:
1. Consistency must run both ways: what looks usable is usable, and what isn't usable looks unusable.
2. Consistency is per move and per city, which is why Dying Light disabled side wall-runs.
3. The two modes stack: Catalyst and Neon White put rehearsed optimisation on top of a legible baseline.

No target game publishes dimensional parkour metrics.

### C1. The test against designer statements

| Game | What designers say | Pole | Source |
|---|---|---|---|
| Dying Light | Binkowski: "Basically anything that looked climbable will be climbable." After that, player routes became unpredictable and quests were rewritten | improvised | (verified, [deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)) |
| Dying Light 1/2 | each move has specific city geometry; side wall-runs disabled in DL1 because the city didn't support them | per-move consistency | (verified, [Kulon 2022](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system)) |
| Mirror's Edge | limit-length jumps gave unclear affordances; push unreachable surfaces away; unclimbable fences, non-movement volumes; lock metrics early | two-way consistency | (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)) |
| Catalyst | core loop is finding optimal routes and shaving seconds; wall scuffs mark run spots; districts rebuilt for readability | hybrid | (verified, [Odeldahl](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)) |
| Neon White | player always knows where to go next; doors always red, on the main path; at least one non-trivial shortcut, never hidden; levels meant to be replayed | rehearsed | (verified, [Esposito](https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity), [Game Informer](https://gameinformer.com/feature/2022/11/25/how-a-neon-white-level-is-made)) |
| Titanfall | players had to be trained to trust walls; wall-running needed a speed bonus to beat just running around | trust must be trained | (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)) |
| Dishonored | guide and attract rather than dictate the path; plausible, interconnected architecture; you see the tower, your path differs | attraction (far-field) | (verified, [PC Gamer](https://www.pcgamer.com/dishonored-arkane-player-improvisation), [Smith](https://www.gamedeveloper.com/design/-i-dishonored-i-s-harvey-smith-player-choice-is-paramount-in-design)) |
| BotW (extra) | triangles at three scales: landmark, view-blocker, tempo; early playtests felt too guided | attraction (far-field) | (verified, [CEDEC translation](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)) |
| Ultrakill | coin has a consistent arc, so mastery comes from rule consistency | rule consistency | (verified, [Hakita](https://intothebluesky.com/2021/10/05/follow-up-interview-with-hakita/)) |
| Ghostrunner | next objective always kept in view | linear framing | (verified, [Inverse](https://www.inverse.com/gaming/ghostrunner-interview-cyberpunk-hotline-miami)) |
| Thief | rope arrows stick to any wood; Thief (2014) restricted them to designated spots | material rule (improvised) vs authored | (reported, [PC Gamer](https://www.pcgamer.com/thief-2014-wasnt-a-great-thief-game-but-it-was-a-decent-burglary-sim)); wooden ceiling = escape route (verified, community guide, [Ludo](https://www.ludo.guide/guide/thief-the-dark-project/3-7-8-rope-arrows)) |

**Supporting details.**
- **Dying Light:** started with hand-placed hooks (50,000+ on a quarter of the map), replaced them with real-time geometry scanning, and delayed the jump button slightly because players couldn't see ledge edges in first person (verified, [deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system), [MCV](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)). Moving the rule into code makes it enforceable at city scale (inferred).
- **Dishonored:** Blink is a short-range teleport onto ledges (reported, [Red Bull](https://redbull.com/se-en/dishonored-2-interview-dinga-bakaba)). It changes the question from "can I climb this?" to "can I stand there?", which is the opposite of momentum flow (inferred).
- **Titanfall:** the camera tilts away from the wall, starting before contact, which confirms the affordance as the player commits (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)).
- **Terminology:** no designer source uses the words improvised vs rehearsed; the framing is the researchers' own.

### C2. Published level-design metrics: almost none exist

| Game / convention | Metric | Value | Source |
|---|---|---|---|
| Titanfall series | top traversal speed | up to 30 mph (13.4 m/s), more than double sprint | (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)) |
| Titanfall 1 | wall-run duration | 1.75 s (3.5 s with Enhanced Parkour Kit) | (reported, [wiki](https://titanfall.wiki.gg/wiki/Wall_Running)) |
| Titanfall 1 | run / sprint | 180.6 / 269.85 u/s | (reported, [Gameranx](https://gameranx.com/updates/id/20713/article/titanfall-raw-weapon-stats-decrypted-titan-health-and-speed-revealed/)) |
| Titanfall 1 (derived) | wall-run length | ~945 u ≈ 24 m (1.75 s at ~2× sprint, if 1 u = 1 inch) | (inferred) |
| Mirror's Edge | official metrics | not published; Silli advises locking and testing metrics early | (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)) |
| Dying Light 2 | NormalJumpHeight / FarJumpHeight | 0.52 / 0.8 (units unknown) | (reported, [Nexus](https://www.nexusmods.com/dyinglight2/mods/111)) |
| Ultrakill | walk / slide / dash / slam | 16.5 / 24 (max 72) / 49.5 / 100 Unity u/s; 3 wall jumps per airborne spell | (reported, [wiki](https://ultrakill.wiki.gg/wiki/Movement)) |
| Apex | sprint / walk / crouch; wall-climb | 7.59 / 5.07 / 2.34 m/s; climb ~6 m; slide ~1 s on flat ground | (reported, [Apex wiki](https://apexlegends.wiki.gg/wiki/Movement)) |
| Neon White | level length | Smackdown fastest run 9.56 s | (verified, [Game Informer](https://gameinformer.com/feature/2022/11/25/how-a-neon-white-level-is-made)) |
| Thief (DromEd) | unit | ~1 ft (~10 in) = 16 UnrealEd units | (verified page, community, [ThieveryUT](https://thieveryut.com/Mapping/DromEdToUnrealEd.html)) |
| Unreal convention | player / eye / wall / hall / door / step | 60×176 cm / 152 cm / 300 cm / ≥150 cm / 110×220 cm / 15×25 cm | (verified, [LDB metrics](https://book.leveldesignbook.com/process/blockout/metrics)) |
| Unity convention | player / wall / hall / door | 1.0×1.8 m (or 2.0) / 3.0 m / ≥2.0 m / 1.25×2.5 m | (verified, [LDB metrics](https://book.leveldesignbook.com/process/blockout/metrics)) |
| Quake/HL/Source | player / eye / wall / hall / door / step | 32×72 u / 64 / 128 / ≥64 / 56×112 / 8×12 | (verified, [LDB metrics](https://book.leveldesignbook.com/process/blockout/metrics)) |
| Quake 1 player box | extent | 32×32×56 u (vs 72 u for the HL/Source hull) | (reported, [GameDev.net](https://gamedev.net/forums/topic/719762-quake-bsp-collision-walls-with-normal-010-are-offset-backwards-allowing-player-to-pass-through)) |

**Not found for any target game:** wall-run wall lengths, jump gaps, mantle and ledge heights, storey heights, or jump heights in metres. The metric set has to come from your own tuning, locked before city construction (inferred, following Silli and Kulon).

### C3. GDC talks, postmortems and primary interviews

| Talk / piece | Source |
|---|---|
| Kulon (Techland), GDC 2018, Dying Light parkour (video) | (verified, [YouTube](https://www.youtube.com/watch?v=uikbLyi-cug)) |
| Dying Light natural-movement deep dive (2016); MCV (2016); DL2 parkour (2022); DL2 city (2022); TechRadar (2023) | (verified, [GD](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system), [MCV](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/), [GD](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system), [GD](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate), [TechRadar](https://www.techradar.com/features/dying-light-2s-head-programmer-replaced-50000-ledges-with-a-magical-one)) |
| Silli, Alphonso, Lehtinen, *The Tao of Level Design*, GDC Europe 2010 | (verified, [slides](https://www.slideshare.net/slideshow/e-silli-taome/5039380), [Vault](https://www.gdcvault.com/play/1013686/)) |
| Dahl & Åberg, *Creating First Person Movement for Mirror's Edge* | (verified, [slides](https://www.slideshare.net/DICEStudio/creating-first-person-movement-for-mirrors-edge-3151885)) |
| Halen, SIGGRAPH 2010, style and gameplay in Mirror's Edge | (verified, [slides](https://www.slideshare.net/slideshow/style-and-gameplay-in-the-mirrors-edge/127661765)) |
| Odeldahl, Catalyst open world (2016) | (verified, [GD](https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-)) |
| Dionne (Respawn), GDC 2018, Titanfall single-player levels with action blocks | (verified, [Vault](https://www.gdcvault.com/play/1025105/Designing-Unforgettable-Titanfall-Single-Player)) |
| Titanfall controls interview (2017); action blocks (2016); Effect and Cause (2016) | (verified, [GD](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right), [GD](https://gamedeveloper.com/design/understanding-i-titanfall-2-i-s-action-block-level-prototyping-process), [GD](https://gamedeveloper.com/design/the-idea-for-i-titanfall-2-i-s-most-iconic-level-predates-the-series-itself)) |
| Chong (Respawn), GDC 2017, Evolution of Rodeo (programming) | (verified, [Vault](https://gdcvault.com/play/1024094/)) |
| Colantonio & Smith (Arkane), GDC 2013 panel; Smith (2015) | (verified, [PC Gamer](https://www.pcgamer.com/dishonored-arkane-player-improvisation), [GD](https://www.gamedeveloper.com/design/-i-dishonored-i-s-harvey-smith-player-choice-is-paramount-in-design)) |
| Steve Lee (Arkane), GDC 2017, holistic level design | (verified video, [YouTube](https://www.youtube.com/watch?v=CpOoTAVeEcU)) |
| Nintendo CEDEC 2017, BotW field level design (translation) | (verified, [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)) |
| Esposito, Neon White (2023); Game Informer feature (2022) | (verified, [GD](https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity), [GI](https://gameinformer.com/feature/2022/11/25/how-a-neon-white-level-is-made)) |
| Kluzek, Ghostrunner (2020) | (verified, [Inverse](https://www.inverse.com/gaming/ghostrunner-interview-cyberpunk-hotline-miami)) |
| Hakita, Ultrakill (2021) | (verified, [ITBS](https://intothebluesky.com/2021/10/05/follow-up-interview-with-hakita/)) |
| Tom Leonard, Thief postmortem (not read) | (reported, [O'Reilly](https://www.oreilly.com/library/view/postmortems-from-game/9781578202140/22_Chapter_15.xhtml)) |

No Neon White, Ghostrunner or Ultrakill GDC level-design talk was found. No talk transcripts were read.

### C4. Premise check: what the evidence implies for a huge, foggy, marker-free city (inferred throughout)

**1. The primary reference is a rehearsed-flow game.**
- **Evidence:** Bloodthief's levels are short (dev times mostly 0:30–0:50), mostly single-route, timed from the first input, instantly restartable, medalled and ghosted (reported, [Sheet](https://docs.google.com/spreadsheets/d/1HdAnAZaL4W4uIpMkvH7w3az-70uQCw1-ZU3z57yp8dk), [GameGrin](https://www.gamegrin.com/reviews/bloodthief-review); verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154), [Store](https://store.steampowered.com/app/2533600/Bloodthief/); details in A4). Its deepest tech (1-frame slam-slide-jumps, vault speed banking) only pays off with repetition.
- **Implication:** take its kit and its feedback loop, not its map structure. In an open city, the equivalent of a Bloodthief level is a known line between two places. Mastery means knowing which lines exist and how to chain them, as with Neon White's shortcuts that can be seen but aren't obvious, and Catalyst's route optimisation.

**2. Bigger dilutes mastery.**
- **Evidence:** Kotaku credits Catalyst's *smaller* map with making routes familiar, while Game Informer complains about repetition (verified, [Kotaku](https://kotaku.com/mirrors-edge-catalyst-the-kotaku-review-1781085684), [Game Informer](https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review)).
- **Implication:** at a fixed authoring budget, prefer more interlinked lines per block over more blocks.

**3. Fog caps the speed at which players can improvise.** Look-ahead over 40 m (arithmetic):

| Speed reference | m/s | Time to cross 40 m |
|---|---|---|
| Mirror's Edge top run, fan figure ([fan wiki](https://mirrorsedge.fandom.com/wiki/Speedrunning), reported) | 7.2 | 5.5 s |
| Quake/Source maxspeed 320 u/s ([QW sv_phys.c](https://github.com/id-Software/Quake/blob/master/QW/server/sv_phys.c#L44-L52), verified) | 8.13 | 4.9 s |
| Mirror's Edge kick-glitch 38 km/h ([SDA](https://speeddemosarchive.com/MirrorsEdge.html), verified page) | 10.6 | 3.8 s |
| Titanfall top ~30 mph ([GD](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right), verified) | 13.4 | 3.0 s |
| Bloodthief cruise 30, *if m/s* ([SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522), reported) | 30 | 1.3 s |
| Bloodthief air dash 50, *if m/s* | 50 | 0.8 s |
| Bloodthief slam-slide-jump 80, *if m/s* | 80 | 0.5 s |

- **Implication:** improvisation happens at cruise speed; the burst tiers are playable only on lines the player already knows.
- **Mechanism:** Bloodthief's friction-above-cruise rule is a ready-made way to enforce this. Set the cruise cap to whatever gives the look-ahead you want, for example 2–3 s ≈ 13–20 m/s at 40 m. Let bursts exceed it briefly and decay. The 2–3 s target is a judgement, not sourced.
- **Unit check:** the "if m/s" reading is plausible. Bloodthief's air dash (50) and walk (15) sit next to Ultrakill's dash (49.5) and walk (16.5) in Unity units (reported, [Ultrakill wiki](https://ultrakill.wiki.gg/wiki/Movement)), and one reviewer's ~100 km/h on the HUD ≈ 28 m/s ≈ the cruise tier (reported, [Impulse Gamer](https://www.impulsegamer.com/bloodthief-review/)). It is still unconfirmed.

**4. Near-miss geometry is the main threat.**
- **Evidence:** Dying Light cut a move the city supported only sometimes, and Silli's limit-length jumps were unreadable (verified, [Kulon 2022](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system), [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)). The wall run is the riskiest move: Bloodthief's was called sluggish (verified that the review says so, [Cubed3](https://www.cubed3.com/games/reviews/pc/bloodthief)), Respawn had to train trust in walls (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)), and Dying Light cut side wall-runs.
- **Implication:** give every move a geometry contract: wall-run surfaces of at least length X, ledges at fixed heights, gaps in fixed classes. Guarantee each contract everywhere the geometry looks eligible, or cut the move.
- **Process:** lock these metrics before building the city. Silli's fix of moving unreachable surfaces farther away doesn't scale to a dense city, so unusable surfaces must *look* unusable through material, shape and fence vocabulary.

**5. Readability must be near-field and rule-based.**
- **Lost to fog:** Arkane's towers, Nintendo's landmark triangles, Ghostrunner's goal-in-view and Catalyst's distant destination.
- **What carries over:**
  - one material per affordance, like Thief's wood rule (e.g. one stone course = always mantleable);
  - scuffs at run-ups (Catalyst);
  - fixed heights (Catalyst railings and vents);
  - a fixed vocabulary for "no" (barbed wire, fences);
  - edge lips and ramps (Silli);
  - a separate value or light contrast for openings, because fog flattens contrast and Catalyst already had a wall-vs-doorway problem;
  - camera tilt before wall contact as confirmation (Respawn);
  - strongly distinct district materials for orientation.
- **Extrapolated:** sound and light sources that cut through fog for long-range orientation.

**6. Map knowledge needs a way to practise without markers.**
- **Evidence:** Bloodthief's praise centres on the one-more-run loop (verified that reviews say so, [Steam reviews](https://steamcommunity.com/app/2533600/reviews/?browsefilter=toprated)), built from a timer on first input, near-instant restart (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)), ghosts (verified, [Store](https://store.steampowered.com/app/2533600/Bloodthief/)) and medals against the dev time (reported, [Guide100](https://steamcommunity.com/sharedfiles/filedetails/?id=3573486379)).
- **Open-city version:** diegetic start and finish points that are audible or visible through fog; a run timer that starts on movement; instant restart to the run's start; opt-in ghosts as player-made route markers (Catalyst Echoes, Bloodthief ghosts).
- **Risk:** without this loop, "map knowledge as mastery" has no feedback, and the open city risks Catalyst's sterility verdict.

**7. Failure in the open city should cost speed, not a stop.**
- **Evidence:** in Bloodthief, the vault returns the run's banked speed after a wall impact (reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522)); Catalyst has the skill roll and Shift recovery (verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf)). Mandatory fights drew the strongest criticism in both games (inferred from A5 and B4).
- **Implication:** keep enemies as movement anchors, not obstacles that stop you.

---

## D. Browser FPS controller: one Quake-lineage core at 120 Hz, your own swept move-and-slide

**Conclusion.** Write the shared Quake/Source accelerate and friction primitives once, keeping air cap and acceleration amount as separate parameters. Add slide, wall-run, wall-jump, mantle, coyote time and buffering, modelled on two open Titanfall-style Source reimplementations, Momentum Mod and 5xp. Run at a fixed 1/120 s with interpolation. Own the swept move-and-slide yourself. Among libraries, three-mesh-bvh is the leanest (~64 KB gz) and Rapier's character controller the most complete (~1.17 MB gz WASM, open bugs). Section E7 recommends backing the sweep with brush planes instead of either.

### D1. Ground/air acceleration, friction, strafe-jump and bhop

**The primitives (verified, [QW pmove.c](https://github.com/id-Software/Quake/blob/master/QW/client/pmove.c#L390-L433), [Source gamemovement.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/gamemovement.cpp#L1706-L1851)).**
```
Accelerate(wishdir, wishspeed, accel):
  addspeed = wishspeed - dot(v, wishdir);  if addspeed <= 0: return
  v += min(accel * dt * wishspeed, addspeed) * wishdir
AirAccelerate: addspeed uses min(wishspeed, 30); accelspeed uses the UNcapped wishspeed
Friction: control = max(speed, stopspeed); drop = control * friction * dt; v *= max(speed - drop, 0) / speed
```

**Why strafing gains speed (inferred, consistent with [jwchong](https://www.jwchong.com/hl/strafing.html)).** Only the projection of v onto wishdir is capped. With wishdir held ⟂ v, each tick adds up to 30² = 900 u²/s² to |v|², with no upper bound.
- At Source's 66.67 Hz the accel term (48) exceeds the cap (30). Gain ≈ 60,000 u²/s² per second, so dv/dt ≈ 30,000/|v|: ~94 u/s² (2.4 m/s²) at 320 u/s.
- At 128 Hz the gain is ~112,000 u²/s² per second, nearly double. Air-strafe gain scales with tick rate, so pick the rate before tuning.
- jwchong gives the general optimum as cos Θ = min(1, (L − k_e·τ·M·A)/|λ|) (verified).

**Why bhop works.** QW runs JumpButton before PM_Friction, so the landing tick applies no friction. Jump re-arms only after the key is released (verified, [pmove.c L645–681](https://github.com/id-Software/Quake/blob/master/QW/client/pmove.c#L645-L681)).

| Parameter | Quake 1 / QW | Quake III | Source SDK 2013 | Metric (1 u = 0.0254 m, inferred) |
|---|---|---|---|---|
| gravity | 800 | 800 | 800 (HL2 600) | 20.3 m/s² (HL2 15.2) |
| maxspeed | 320 | — | 320 | 8.13 m/s |
| stopspeed | 100 | 100 | 100 | 2.54 m/s |
| accelerate | 10 | 10 | 10 (Xbox 7) | — |
| air accel | cvar 0.7, but pmove passes the ground accel (10) | 1, no 30 cap | 10 | — |
| air wishspeed cap | 30 | none | 30 | 0.76 m/s |
| friction | 4 (×2 at ledge edges) | 6 | 4 × surface | exp. decay 4/s or 6/s above stopspeed |
| jump | +270 u/s | 270 | 268.33 (45 u apex); HL2 160 | 6.86 / 6.82 m/s; apex 1.16 / 1.14 m |
| step | — | 18 | 18 | 0.46 m |
| velocity clamp | — | snapped (rounded) each pmove | 3500 per axis | 88.9 m/s |
| tick | — | pmove_msec 8 (125 Hz) | 15 ms (66.67 Hz) | — |

All values (verified, [QW sv_phys.c](https://github.com/id-Software/Quake/blob/master/QW/server/sv_phys.c#L44-L52), [Q3 bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c#L34-L47), [Q3 bg_local.h](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_local.h#L25-L34), [movevars_shared.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/movevars_shared.cpp#L19-L96), [const.h](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/public/const.h#L31-L33)). Below stopspeed, friction is a constant 400 u/s² (Source) or 600 u/s² (Q3) (inferred from code).

### D2. Slide and slide-hop

Respawn has said only this about Titanfall 2's slide: crouch while sprinting starts it, it gives a small boost, it is harder to stop or turn, it reuses ground code, and it enables slide-hopping (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)). No official numbers were found.

| Parameter | Momentum Mod parkour | 5xp (Titanfall 2 recreation, 128 Hz) |
|---|---|---|
| entry | 2D speed > 167.5 u/s (4.25 m/s) | ≥ 200 u/s (5.08 m/s) |
| boost | raise speed along velocity to 400 u/s (10.2 m/s) if below | + min(150, 400 − speed): +3.81 m/s up to a 10.16 m/s cap |
| cooldown | value 2, decremented in ms (≈1 tick; a quirk) | 2.0 s |
| slide friction | exponential 0.4/s × surface friction, no stopspeed floor | v × 0.7 per s, then −50 u/s² (−1.27 m/s²); 400 u/s² when wanting to stop |
| exit / steer | — | stops below 125 u/s; can't end above 350; steering accel 50; max angle dot 0.6 |
| jump out | normal jump | height 50 u; jumping out of a boost sets horizontal speed to 350 if above 0.85×350 |
| bhop tax | — | jump within 0.1 s of landing: −12 u/s (never below 450), height ×0.75 |
| feel | — | FOV ×1.1 over 0.25 s; side tilt 15° |

Sources: (verified, [Momentum code](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L3187-L3315), [Momentum cvars](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/movevars_shared.cpp#L123-L136), [5xp cvars](https://github.com/5xp/parkour/blob/develop/mp/src/game/shared/movevars_shared.cpp), [5xp code](https://github.com/5xp/parkour/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L3410-L3530)). The Momentum boost and cooldown readings are interpretations (inferred).

A robust slide needs: entry above v_min; a one-shot boost min(boost, cap − speed) gated by a cooldown; friction far below walking friction; an exit below v_stop; and a jump-out that keeps horizontal speed. The cap and the cooldown are what stop infinite slide-hop speed (inferred). Whether 5xp's numbers come from Titanfall 2 data or from matching the feel is not stated.

### D3. Wall-run and wall-jump, including wall-to-wall kicks

**Respawn's design notes (verified, [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)).**
- The wall-run was prototyped by pulling the player toward walls; gravity was added later and pulls down gradually.
- The system must ignore step sides, and slopes are complicated.
- Titanfall 2 stopped runs from carrying the player over wall tops.
- The camera tilt starts during the jump toward the wall.
- Wall-running and wall-jumping both add speed.

| Parameter | Momentum Mod | 5xp (TF2 recreation) |
|---|---|---|
| detection | airborne hit with plane normal.z < 0.5; touching two walls sums the normals | airborne wall touch; feet hull trace at half height within 13 u (0.33 m); steps rejected (up 16, across 2, down 16, normal.z ≥ 0.7) |
| entry | clip velocity to the wall plane, +60 u/s, vz = 0; maxspeed = max(360, speed) | same wall if dot(n, last) > 0.9: re-attaching higher is refused, lower is a weak run (full gravity, no boost); upwall boost raises vz to 250 once per airborne spell |
| duration | 2.0 s | 1.75 s |
| gravity | vz clamped to [−50, +25] u/s ([−1.27, +0.64] m/s) | gravity ×0.75 (600 u/s²), ramped linearly from 0 to full over 1 s |
| speed | accelerate toward 300 u/s (7.62 m/s) along the wall; cap decays linearly from entry + 60 to 300; strafe input ignored | horizontal cap 340 u/s (8.64 m/s), 50 backwards; vertical cap 225; horizontal accel 1400 u/s² |
| end | turning > 54° while > 250 u/s; feet off the wall → 0.75 s lockout; push-off 16 u/s | decelerate at 3000 u/s² before running off the wall top |
| camera | roll 14° × sin(yaw − wall yaw), eased out over the last 0.5 s | tilt max 15° at 6 rad/s, starting 0.25 s before predicted contact |
| wall jump | +205 along the normal, +60 along horizontal velocity, forward boost ≤ 45, plus the normal jump | outward speed topped up to 205 u/s (5.21 m/s), scaled to 0.2× if looking and pushing into the wall; vz += clamp(230 − vz, 0, 345) (5.84 m/s); input 75·wishdir (1.91 m/s) |
| coyote after run | 0.2 s | 0.2 s |

Sources: (verified, [Momentum code](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L3384-L3765), [Momentum cvars](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/movevars_shared.cpp#L123-L283), [5xp code](https://github.com/5xp/parkour/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L3555-L3740), [5xp wall jump](https://github.com/5xp/parkour/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L1913-L1971)). Metric conversions (inferred).

**Wall-to-wall kicks (inferred).** Under the 5xp rules, facing walls have a normal dot of ≈ −1, so each counts as a different wall and gets a fresh run. The same-wall height rule plus a boost flag per airborne spell stops infinite climbing.

**Port pattern (inferred).** Take wall candidates from the collision step's contact normals (|n.y| < 0.5 while airborne). Confirm with a feet-band and a head-band trace toward −n, plus a wall-top probe. Use raycasts only for the 0.22–0.25 s camera-tilt anticipation.

### D4. Mantle / ledge detection

**Two published patterns (verified).**
- **ALS-Community:**
  1. A forward capsule sweep at the middle of the ledge band; if the hit surface is walkable, it isn't a wall, so reject.
  2. A downward sphere sweep from above the hit point must find a walkable top.
  3. Check that the capsule fits at the top.
  4. Classify: falling → catch; above 125 cm → high mantle; otherwise low mantle.

  Sources: [ALS code](https://github.com/dyanikoglu/ALS-Community/blob/main/Source/ALSV4_CPP/Private/Components/ALSMantleComponent.cpp#L158-L287). The band values live in data assets that weren't readable.
- **Momentum's scramble:** a waist trace must hit; the eye-level trace must be open; there must be headroom up to 28 u; a down-trace must land on normal.z ≥ 0.7 above step height. Then vz = 200 u/s ([Momentum code](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L4069-L4192)).

Titanfall and Apex mantle heights were not found; Apex wall-climb is ~6 m (reported, [Apex wiki](https://apexlegends.wiki.gg/wiki/Movement)). Bloodthief's vault, which releases the peak speed since you last touched ground, is a design layer on top of any of these detection schemes (inferred; A1).

### D5. Coyote time and jump buffering

| System | Coyote | Buffer | Source |
|---|---|---|---|
| Celeste | 0.1 s (JumpGraceTime) | not in public repo | (verified, [Player.cs](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs#L48)) |
| Momentum Mod | 0.2 s; also granted when a wall-run ends | — | (verified, [cvars](https://github.com/momentum-mod/game/blob/develop/mp/src/game/shared/movevars_shared.cpp#L272-L277)) |
| 5xp | 0.2 s | 1 tick at 128 Hz (≈7.8 ms) for ground and wall jumps; an airborne buffer predicts wall touch so a jump pressed just early fires on contact | (verified, [README](https://github.com/5xp/parkour), [code](https://github.com/5xp/parkour/blob/develop/mp/src/game/shared/momentum/mom_gamemovement.cpp#L1404-L1600)) |

A community claim of 5-frame Celeste windows conflicts with the source's 0.1 s; the source wins (reported, [gamejuice](https://gamejuice.pages.dev/articles/platformer-juice-celeste-model)). Store both windows in ticks (0.1 s = 12 ticks at 120 Hz), keep separate ground and wall windows, and consume both timers on jump (inferred).

### D6. Fixed timestep in the browser

- **Fiedler's accumulator:** clamp frame time (0.25 s in the article), step a fixed dt, and render with alpha = accumulator/dt interpolation (verified, [Fiedler](https://gafferongames.com/post/fix_your_timestep/)).
- **Reference rates:** Source 66.67 Hz, Q3 125 Hz, 5xp 128 Hz, Rapier's default dt 1/60, and Bloodthief 60 Hz (verified, [const.h](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/public/const.h#L31-L33), [g_main.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_main.c#L178-L179), [5xp](https://github.com/5xp/parkour), [Rapier](https://github.com/dimforge/rapier/blob/master/src/dynamics/integration_parameters.rs#L196-L208), [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)).
- **Browser constraints:** rAF follows the display rate and pauses in background tabs (verified, [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)). Chrome throttles hidden-page timers to once per second, then once per minute (verified, [Chrome blog](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)).
- **three.js examples use variable-dt substeps, not a fixed step:** games_fps uses min(0.05, Δ)/5; the three-mesh-bvh example uses min(Δ, 0.1)/5 (verified, [games_fps](https://github.com/mrdoob/three.js/blob/dev/examples/games_fps.html#L479-L486), [characterMovement.js](https://github.com/gkjohnson/three-mesh-bvh/blob/master/example/characterMovement.js#L473-L496)).

**Recommendation (inferred).**
- **Step:** dt = 1/120 s, which gives exactly 1 step per frame at 120 Hz and 2 at 60 Hz, with interpolation at 144 Hz.
- **Clamps:** clamp frame time to ~0.1 s, cap at 8–12 steps per frame, and reset the accumulator on `visibilitychange`.
- **Rendering:** interpolate the camera position between ticks, but apply mouse look at render rate.
- **Tuning caveat:** Bloodthief's 60 Hz and 5xp's 128 Hz tunings won't transfer unchanged, because air-strafe gain depends on tick rate (D1).

### D7. Tunnelling

| Approach | Behaviour | Source |
|---|---|---|
| three-mesh-bvh example | discrete overlap push-out, not a sweep; a missed-contact bug was fixed in PR #934 (2026-10-28), so ≥ v0.10.1 is needed | (verified, [example](https://github.com/gkjohnson/three-mesh-bvh/blob/master/example/characterMovement.js#L366-L452), [#933](https://github.com/gkjohnson/three-mesh-bvh/issues/933)) |
| three.js Octree + Capsule | players walk through walls at low fps; a maintainer calls it unreliable and substeps a hack | (verified, [#21921](https://github.com/mrdoob/three.js/issues/21921)) |
| Rapier character controller | every iteration is a cast_shape sweep (up to 20) | (verified, [character_controller.rs](https://github.com/dimforge/rapier/blob/master/src/control/character_controller.rs#L338-L362)) |
| Rapier rigid bodies | automatic CCD isn't applied against triangle meshes; soft CCD available | (verified, [docs](https://rapier.rs/docs/user_guides/javascript/rigid_bodies)) |
| Jolt CharacterVirtual | shape-cast sweeps with 0.02 padding | (verified, [CharacterVirtual.h](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Character/CharacterVirtual.h#L46-L55)) |
| cannon-es | no CCD; trimesh collides with sphere and plane only | (verified, [dist](https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js)) |

**Rule of thumb for discrete solvers (inferred).** Keep displacement per step under the capsule radius. With r = 0.35 m that means ≥86 Hz at 30 m/s and ≥143 Hz at 50 m/s. Bloodthief-tier speeds therefore demand a real sweep: conservative advancement, then slide along the hit normal, repeated 3–5 times. That is the Quake `TryPlayerMove` pattern.

### D8. Collision libraries compared

| | three-mesh-bvh (hand-written) | Octree + Capsule | Rapier KCC | Jolt CharacterVirtual | cannon-es |
|---|---|---|---|---|---|
| Sweep | DIY (discrete in example) | no | yes | yes | no |
| Slopes / steps / snap | DIY | floor if normal.y ≥ 0.15 only | yes / autostep / snap | yes / WalkStairs / StickToFloor | no character controller |
| Per-contact normals | every triangle | aggregate | computedCollision(i).normal1/2 | GetActiveContacts | body contacts |
| Internal edges | DIY | DIY | fixed since 0.16 | active edges + enhanced removal | — |
| Download (gz) | ~64 KB full module | ~5 KB | ~1.17 MB WASM + JS | ~0.75 MB WASM + JS | ~75 KB |

Sources: (verified, measured: [three-mesh-bvh](https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.10.1/build/index.module.js), [Octree.js](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/math/Octree.js), [rapier3d](https://data.jsdelivr.com/v1/packages/npm/@dimforge/rapier3d@0.21.0), [jolt-physics](https://registry.npmjs.org/jolt-physics/latest), [cannon-es](https://registry.npmjs.org/cannon-es/latest)). The capability rows are a synthesis of verified items (inferred).

**Pitfalls (all verified).**
- **three-mesh-bvh:** the character slid down ramps under sequential push-out ([#251](https://github.com/gkjohnson/three-mesh-bvh/issues/251)); the capsule must start outside geometry ([#370](https://github.com/gkjohnson/three-mesh-bvh/issues/370)); the triangle loop has no early-out, and the author recommends simplified collision geometry ([#455](https://github.com/gkjohnson/three-mesh-bvh/issues/455)).
- **Octree + Capsule:** collision drops out periodically while idling on a ramp ([three.js #28660](https://github.com/mrdoob/three.js/issues/28660)).
- **Rapier character controller:**
  - drops a tick of horizontal motion on level ground, still open ([#1068](https://github.com/dimforge/rapier/issues/1068));
  - stutters and feels sticky on walls ([rapier.js #191](https://github.com/dimforge/rapier.js/issues/191));
  - ignores the slope limit without gravity, with gravity causing client/server divergence ([#274](https://github.com/dimforge/rapier.js/issues/274)).

**Browser starting values.**
- **games_fps:** gravity 30 m/s², capsule r 0.35, accel 25 on the ground / 8 in the air, jump 15 m/s (verified, [games_fps](https://github.com/mrdoob/three.js/blob/dev/examples/games_fps.html#L90-L245)).
- **three-mesh-bvh example:** gravity −30, speed 10, jump 10, capsule r 0.5 (verified, [characterMovement.js](https://github.com/gkjohnson/three-mesh-bvh/blob/master/example/characterMovement.js)).

D's own recommendation: three-mesh-bvh with a hand-written swept `TryPlayerMove`, medium confidence. Choose Rapier only if built-in autostep, snap and platforms are worth ~1.2 MB plus workarounds for its bugs (inferred). Section E7 refines which data the sweep tests against.

### D9. Bloodthief's numbers next to the reference values

| Parameter | Bloodthief (units unconfirmed) | Quake / Source | Titanfall-style (Momentum / 5xp / Respawn) | Ultrakill (Unity u) |
|---|---|---|---|---|
| Physics tick | 60 Hz, cut from 90 (verified, [P0.2.2](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5842939267361907154)) | 66.67 Hz Source; 125 Hz Q3 (verified) | 128 Hz (verified, [5xp](https://github.com/5xp/parkour)) | not found |
| Base speed | walk 15 (reported) | maxspeed 320 u/s = 8.13 m/s (verified/inferred) | TF1 run 180.6 / sprint 269.85 u/s (reported); Apex sprint 7.59 m/s (reported) | walk 16.5 (reported) |
| Cruise cap | slide/crouch soft cap ~30, enforced by friction above 30 (reported) | none on air-strafe; ground friction 4/s (verified) | slide boost cap 400 u/s = 10.2 m/s (verified); TF top ~13.4 m/s (verified) | slide 24, up to 72 (reported) |
| Air control | holding a direction adds velocity; per-weapon stat (reported/verified) | air wish cap 30 u/s, accel 10 (Source) (verified) | extra air accel ×2.0 to help start wall-runs (verified, 5xp) | not found |
| Burst | air dash 50; slam-slide-jump ~60, 80+ chained (reported) | — | wall-jump out 205 + up 230 u/s (verified) | dash 49.5; slam 100 (reported) |
| Wall-run | slows fall, keeps upward momentum; blocked when looking straight at or away from the wall (reported); duration not found | — | 1.75–2.0 s; gravity clamped or ramped; min 45° away from the wall normal (Momentum stick_angle) (verified) | not found |
| Wall-jump limit | 6 free per airborne spell, then 1 blood each (verified, Jul 2024) | — | same-wall rule: no higher re-attach (verified, 5xp) | 3 per airborne spell (reported) |
| Wall-jump vector | fixed vertical; horizontal ⟂ view, added to velocity (reported) | — | normal 205 + velocity-direction 60 + forward ≤ 45 (Momentum) (verified) | not found |
| Mantle | vault releases peak speed since last ground/dash (reported) | — | scramble vz 200 u/s (verified, Momentum) | not found |
| Coyote / buffer | not found; slide landing has no timing window, just hold (reported) | — | 0.2 s / 1 tick (verified) | not found |
| Gravity / jump | not found | 800 u/s² (20.3 m/s²); jump 270 u/s (verified) | 5xp gravity ×0.75 of 800 (verified) | not found |

If Bloodthief's units are ≈ m/s, its walk is ~1.8× Quake's run speed and its cruise ~2.2× Titanfall's top speed. Its 60 Hz tick then moves 0.5–1.3 m per step at 30–80, which only works with swept collision. How Bloodthief's controller handles this is not found (inferred).

---

## E. Level authoring: TrenchBroom brushes for structure and collision, Blender glTF for detail, your own compiler

**Conclusion.** Mirror Bloodthief's proven toolchain: TrenchBroom brushes for all structure and movement collision. Write an offline Node compiler (.map → per-chunk .glb + brush-plane collision + entity JSON), because no maintained three.js .map loader exists. Use Blender → glTF for ornate kit props: extras become userData, linked duplicates become InstancedMesh, and meshopt handles compression. Keep those props out of movement collision. Prebuild everything offline for GitHub Pages.

### E1. Blender → glTF → three.js: every link works, but glTF has no collider concept

- **Custom properties:** they export to glTF `extras` when Include → Custom Properties is set (verified, [Blender glTF docs](https://raw.githubusercontent.com/KhronosGroup/glTF-Blender-IO/main/docs/blender_docs/scene_gltf2.rst)). GLTFLoader copies object extras into `userData` (verified, [GLTFLoader.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/loaders/GLTFLoader.js)).
- **Instancing:** the GPU Instances option writes `EXT_mesh_gpu_instancing` for linked duplicates, with limits: instances must be meshes with no children, under one parent, with no material variation (verified, Blender docs). GLTFLoader turns these into `InstancedMesh` (verified, GLTFLoader). Geometry Nodes instance export is experimental (verified), and one user reports multiple meshes all exporting as the first (reported, [forum](https://discourse.threejs.org/t/ext-mesh-gpu-instancing-not-supporting-multiple-geometries/49611)).
- **Compression:** Draco, meshopt (EXT or KHR), WebP and KTX2 export from Blender and load in r188 with the matching decoders (verified, Blender docs, GLTFLoader). glTF-Transform CLI 4.5.1 offers optimize/meshopt/draco/webp/ktx2 (verified, [CLI README](https://raw.githubusercontent.com/donmccurdy/glTF-Transform/main/packages/cli/README.md)).
- **Baked look:**
  - KHR_materials_unlit maps to MeshBasicMaterial;
  - COLOR_0 maps to vertexColors;
  - sampler 9728 maps to NearestFilter;
  - baked AO and emissive maps are supported.

  Sources: (verified, Blender docs, GLTFLoader).
- **Collection Exporters:** one-click re-export per collection, with collection properties as scene extras, which suits one collection = one chunk (verified, Blender docs).
- **Missing piece:** collision. Use a dedicated low-poly COLLISION collection of large planar faces, tag objects by custom property or material name (e.g. `COL_wallrun`), and take face normals rather than smoothed vertex normals (inferred).

### E2. TrenchBroom .map into the browser: three routes

- **TrenchBroom itself:**
  - **Convex by construction:** brushes are intersections of half-spaces, so every brush is automatically convex (verified, [manual](https://trenchbroom.github.io/manual/latest/)).
  - **Custom-game support:** GameConfig.cfg, FGD, loose PNG textures one folder under `textures/`, smart tags by texture/classname/flag, compile profiles that run external tools, linked groups, and Valve 220 per-face UV axes (verified, manual).
  - **Release:** GPL-3, v2026.2 ships a native macOS arm64 build (49.3 MB) (verified, [releases](https://api.github.com/repos/TrenchBroom/TrenchBroom/releases)). GPL covers the editor, not your .map files (inferred).
- **(a) Runtime .map parsing:**
  - `@personalidol/quakemaps-views` is stale (2022) (verified, [npm](https://registry.npmjs.org/@personalidol/quakemaps-views)).
  - mandreljs (0.0.2, Oct 2026, 0★) proves a TrenchBroom → ericw-tools → BSP → static-host pipeline but is immature (verified, [npm](https://registry.npmjs.org/mandreljs)).
  - three.js keeps BSP loaders out of core (reported, [forum](https://discourse.threejs.org/t/quake-bsp-map-loader/24526)).
  - The Level Design Book lists no web integration; its worst case is exporting to OBJ and losing entity data (verified, [LDB](https://book.leveldesignbook.com/appendix/tools/trenchbroom)).
- **(b) BSP via ericw-tools:**
  - **Gain:** baked lightmaps.
  - **Cost:** ericw-tools 2.x is still alpha, and its macOS binary's architecture is unstated (verified, [releases](https://api.github.com/repos/ericwa/ericw-tools/releases)).
  - **Collision mismatch:** Q1 BSP collides via fixed-size clip hulls (reported, [VDC Clipnode](https://developer.valvesoftware.com/wiki/Clipnode), [QuakeSpasm](https://sources.debian.org/src/quakespasm/0.93.2%2Bdfsg-2/Quake/world.c)), which doesn't fit a custom capsule or slide hitbox (inferred).
- **(c) Offline compile, recommended (inferred):**
  1. Parse Valve-220 .map.
  2. Build brush vertices by three-plane intersection.
  3. Emit per-chunk render .glb: drop skip/clip faces, merge by texture.
  4. Emit per-chunk collision: per-brush planes + AABB + surface tag from texture name or FGD key.
  5. Emit entity JSON.

  Convert Z-up to Y-up. Pick a scale: func_godot defaults to 32 u = 1 m (verified, [func_godot settings](https://raw.githubusercontent.com/func-godot/func_godot_plugin/main/addons/func_godot/src/map/func_godot_map_settings.gd)).
- **Precedents:**
  - **func_godot:** offers per-brush CONVEX collision (verified, [solid class](https://raw.githubusercontent.com/func-godot/func_godot_plugin/main/addons/func_godot/src/fgd/func_godot_fgd_solid_class.gd)).
  - **Q1K3:** a browser game built in TrenchBroom with a custom C compiler reducing brushes to axis-aligned blocks, and collision on a 128³ bit grid (verified, [making-of](https://phoboslab.org/log/2021/09/q1k3-making-of)).
  - **Q3:** sweeps AABBs against brush planes (reported, [cm_trace.c](https://grok.dragonflybsd.org/xref/dports/games/worldofpadman/worldofpadman-1.2.20080621/code/qcommon/cm_trace.c)).
  - **bevy_trenchbroom:** shows non-Godot engines adopting the same pattern (verified, [GitHub](https://api.github.com/repos/Noxmore/bevy_trenchbroom)).
- **Detail:** brushes are poor for gargoyles and tracery. Use point entities that reference Blender .glb props, either non-colliding or with box proxies, so procedural or ornate detail never breaks movement collision (inferred).

### E3. Other credible options

| Option | Verdict | Source |
|---|---|---|
| Godot (func_godot or CSG) → glTF export | visuals export; collision shapes and metadata aren't documented; CSG is mainly for prototyping | (verified, [Godot export](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/exporting_3d_scenes.html)); (reported, [CSG](https://docs.godotengine.org/en/stable/tutorials/3d/csg_tools.html)) |
| Unity + ProBuilder | Dusk's solo path (its developer used ProBuilder for everything); Unity is heavy | (verified, [Dusk interview](https://gamedeveloper.com/design/more-than-a-throwback-how-i-dusk-i-nails-the-best-parts-of-90s-fps-games)) |
| Needle Engine | Unity/Blender → three.js with components; commercial use needs a licence; the free tier keeps branding | (verified, [Needle FAQ](https://engine.needle.tools/docs/reference/faq)) |
| PlayCanvas | an engine switch (Venge.io) | (reported, [itch.io](https://onrush.itch.io/vengeio)) |
| WFC / procedural assists | proven for tiles and towns (Bad North, Townscaper), not hand-made FPS levels | (reported, [WFC README](https://github.com/mxgmn/WaveFunctionCollapse)) |
| three.js editor | a scene inspector, not a level editor | (inferred) |

### E4. Scaling a huge, dense world on GitHub Pages

- **Hosting limits:** site ≤ 1 GB, soft 100 GB/month bandwidth, 10-minute deploy timeout (verified, [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).
- **No COOP/COEP headers:** GitHub Pages can't set them, so `ParallelMeshBVHWorker` (which needs SharedArrayBuffer) is unavailable without the reload-on-first-load coi-serviceworker hack (reported, [#13309](https://github.com/orgs/community/discussions/13309), [coi-serviceworker](https://www.github.com/gzuidhof/coi-serviceworker); verified worker requirement, [three-mesh-bvh README](https://raw.githubusercontent.com/gkjohnson/three-mesh-bvh/master/README.md)).
- **BVH serialization:** `MeshBVH.serialize/deserialize` lets BVHs be built in Node and shipped as binary (verified, [API.md](https://raw.githubusercontent.com/gkjohnson/three-mesh-bvh/master/API.md)). No build-time benchmark was found.
- **Draw calls:** budgets are third-party only (e.g. under 200); the consensus is to measure `renderer.info` (reported, [forum](https://discourse.threejs.org/t/how-can-i-optimise-my-three-js-rendering/42251)).
- **Layout (inferred):**
  - a 64–128 m chunk grid, each chunk with a `.glb` and a `.col.bin`, keeping 3×3 chunks loaded;
  - the far plane at fog end gives effectively free distance culling;
  - offline zone visibility if fog isn't enough;
  - brush collision at ~100–200 bytes per brush, far below a triangle BVH;
  - generated chunks kept out of git history (build in an Action and deploy the artifact).

### E5. What comparable solo or tiny-team games used

| Game | Engine / authoring | Source |
|---|---|---|
| Bloodthief (solo) | Godot 4 + TrenchBroom; importer unnamed, func_godot likely | (verified, [MapGuide](https://blargis.github.io/bloodthief_docs/mapping-guide/), [Workshop post](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1815580768268565)); importer (inferred) |
| Dusk (solo) | Unity + ProBuilder for everything | (verified, [Game Developer](https://gamedeveloper.com/design/more-than-a-throwback-how-i-dusk-i-nails-the-best-parts-of-90s-fps-games)) |
| Q1K3 (browser, js13k) | TrenchBroom → custom C compiler; voxel-grid collision | (verified, [making-of](https://phoboslab.org/log/2021/09/q1k3-making-of)) |
| ULTRAKILL | Unity; level tool not found | (reported, [Wikipedia](https://en.wikipedia.org/wiki/Ultrakill)) |
| Neon White | Unity; encounters blocked out separately, then assembled | (reported, [Game Developer](https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity)) |
| Cruelty Squad | Godot; developer tooling not found | (reported, [TCRF](https://tcrf.net/Cruelty_Squad)) |
| Severed Steel (mostly solo) | UE4 + Voxel Plugin | (reported, [Gamepressure](https://gamepressure.com/games/severed-steel/z55f6d)) |
| Prodeus | Unity; ships a brush-style editor | (reported, [Wikipedia](https://en.wikipedia.org/wiki/Prodeus)) |

No browser FPS was found that uses real brush collision with a parkour controller. Krunker's engine is unconfirmed.

### E6. Footprint on an 8 GB Apple Silicon laptop

- **TrenchBroom:** native arm64, a 49.3 MB zip, and a high-performance renderer for huge maps per its manual (verified, [releases](https://api.github.com/repos/TrenchBroom/TrenchBroom/releases), [manual](https://trenchbroom.github.io/manual/latest/)).
- **Blender:** lists 8 GB as the *minimum*, with 32 GB recommended (reported, [blender.org](https://www.blender.org/download/requirements/)).
- **Unity:** the heaviest option; its footprint was not verified.
- **Lowest-RAM loop:** TrenchBroom + a Node compiler + one browser tab. Keep Blender for small, linked kit files (inferred).

### E7. Reconciling D (triangle BVH) and E (convex brushes): they combine; brushes should own movement collision (inferred throughout)

**Conflict or combination?** Both notes agree on the controller: own the velocity integration and use a Quake-style swept `TryPlayerMove` with clip planes. They differ only on what `trace(start, end, hull) → {fraction, normal, surface}` tests against. So the two recommendations are layers of one design, not rivals.

| Concern | Convex brush planes (E) | Triangle BVH via three-mesh-bvh (D) |
|---|---|---|
| Sweep primitive | Q3 sweeps AABBs against brush planes; the hit gives an exact entry fraction and the authored plane normal (reported, [cm_trace.c](https://grok.dragonflybsd.org/xref/dports/games/worldofpadman/worldofpadman-1.2.20080621/code/qcommon/cm_trace.c)) | must be hand-written; the library example is discrete push-out (verified, [example](https://github.com/gkjohnson/three-mesh-bvh/blob/master/example/characterMovement.js#L366-L452)) |
| Hull shape | AABB is native. Momentum and 5xp, the parkour references, are built on hull traces (verified, D3). A capsule needs plane offset plus bevel handling | capsule-segment distance is native to the example (verified) |
| Wall-run normals | one authored plane per face; surface tag from texture name or FGD key via TrenchBroom smart tags (verified manual; use inferred) | per-triangle normals available (verified), but bevelled art yields many small triangles, so you still need a separate clean collision mesh (author's advice, verified, [#455](https://github.com/gkjohnson/three-mesh-bvh/issues/455)) |
| Internal-edge snagging | none inside a brush (convex by construction); seams between adjoining brushes untested | DIY; sequential push-out caused ramp sliding (verified, [#251](https://github.com/gkjohnson/three-mesh-bvh/issues/251)) |
| Runtime bundle | custom tracer, small (not measured); data ~100–200 B per brush | ~64 KB gz module (verified, measured) + serialized BVH per chunk (size not found) |
| Build tooling | must write the .map compiler (no maintained loader, verified) | Blender → glTF works today; prebuild BVHs in Node |
| Ornate detail | poor fit | handles any mesh |

**One recommendation (confidence: medium).**
- **Movement:** convex brushes are the *only* movement-collision data, swept with a hand-written AABB-hull (or vertical capsule) trace in the Q3 cm_trace style, at 120 Hz, with no physics library.
- **Rule:** if the player can stand on it, run on it or mantle it, it is a brush. Ornate Blender props are non-colliding or get brush/box proxies.
- **three-mesh-bvh:** deferred until a query that doesn't drive movement needs it, such as sword hits on props, camera collision or decals.

**Why this wins.**
- It matches the reference parkour code's hull-trace model.
- It gives wall-run and mantle tests exact, authored normals and wall tops.
- It ships the smallest runtime.
- The texture on a brush face is both its look and its collision tag, so the toolchain enforces "looks runnable = is runnable" (C4 points 4–5).

**Why only medium confidence.** No web demo of brush collision with a parkour controller was found (E gap). The compiler and tracer are unwritten work, the brush-seam behaviour is untested, and there are no benchmarks.

**What would flip it.** If the movement surfaces must be curved or sculpted, switch the single representation to D's triangle BVH, fed by a clean, authored collision mesh.

---

## Inconsistencies found in the notes and how they were handled

- **Bloodthief level count** (30 store / 31 developer / 37 site): reconciled as acts / acts + one more level (likely the boss, but the site files B under Off the Path) / everything. The 31st level is unconfirmed (A4).
- **Weapon count:** 19 (site) vs 20 (store) vs more than 20 (developer). Flagged, not resolved (A4).
- **Wall-jump blood cost:** 6 free, then 1 blood each (developer, Jul 2024, verified) vs free (Cubed3 at launch, reported). Possibly the rule changed, or the reviewer never exceeded 6. Unresolved.
- **Medal vs sword naming:** God Killer/Godkiller is the medal and dev time; Godslayer is a sword gating the Stone Realms (reported). Kept distinct.
- **Clear lengths:** the notes' "typical clears 1–5 minutes" contradicts their own medians (42 s–401 s). Corrected (A4). Thresholds, dev times, WRs and medal shares otherwise cross-check (A4).
- **Silli's slides:** C says the event/year isn't stated; B identifies GDC Europe 2010 via GDC Vault (verified). B's attribution used.
- **Mirror's Edge kick-glitch speeds:** C tags them as search-snippet only, but B read the SDA page. B used (verified page, community-measured).
- **Catalyst names:** Runner's Vision (Catalyst manual) vs Runner Vision (2008). Dashes, Time Trials, Beat L.E. and Echoes are official; *Runner's Routes* was not found.
- **Celeste coyote time:** 0.1 s in source vs a 5-frame community claim. Source used.
- **B's corrections log applied:** the 2008 gun-speed claim is reported only; the claim about a two-button blog repost has no located source and is omitted; the review quotes about a confusing city have unconfirmed outlets and are omitted.
- **Ultrakill S-rank:** the example is internally ambiguous in C; not used.

## Gaps and blocked sources

- **Bloodthief:**
  - **Not found:** developer constants (gravity, jump, accel, friction, coyote, buffer), wall-run duration and cap, speed units, blood capacity/drain/per-kill/default dash cost, the effect of a sword swing on momentum, XP formula, Dung threshold, full medal tables (only 4 of 37 read), importer name, controller internals.
  - **Blocked or unread:** speedrun.com (403), PCGamingWiki (403); no Reddit threads surfaced; devlog videos not watched.
- **Mirror's Edge / Catalyst:**
  - **Not found:** any published speed, acceleration, jump or wall-run values; a primary rationale for the two-button scheme (EA post 404); the official 2008 manual.
  - **Blocked:** Fandom wiki (402); StrategyWiki, Giant Bomb, GameSpot, GMTK transcript, PopMatters (403).
- **Flow / metrics:**
  - **Not found:** wall-run lengths, gap distances, ledge or storey heights for any target game; Blink range; Thief mantle rules; Ghostrunner surface marking.
  - **Unread:** no GDC talk transcripts were read; the Thief postmortem; the Kulon, Dionne and Steve Lee talks.
- **Controller:**
  - **Not found:** official Respawn slide, wall-run and mantle values; whether 5xp's values come from game data; rAF jitter data at 120 Hz; library tunnelling benchmarks; three-mesh-bvh build-time benchmarks.
  - **Not verified:** whether rapier.js 0.21 includes internal-edge flags or the kinematic-platform code.
  - **Blocked:** Valve Developer Community "Dimensions" page (403).
- **Authoring:**
  - **Not found:** a maintained MIT three.js .map loader; any web demo of brush collision with a parkour controller.
  - **Not verified:** the architecture of the ericw-tools macOS binary; whether Godot glTF export carries metadata or colliders; Blender's requirements page (403); Needle pricing (empty page); Krunker's engine.
