# Cap the push, not the speed

## Summary

- **One space serves every skill level when it can be played at different speeds and costs of failure.** Parks put easy and hard versions of one element side by side, in view (verified, [Sport NZ guide](https://sportnz.org.nz/media/b1gjnvoy/250912_24914_skatepark-planning-and-design-guide.pdf)). Movement-map communities grade one course twice, with and without checkpoints (verified, [CS2KZ API](https://api.cs2kz.org/maps?limit=1000)).
- **Hard maps are hard through sustained precision:** steeper, narrower surfaces, gaps near the record range, speed windows, few rests. No community publishes per-tier dimensions; one mapping guide lists them as a to-do (verified, [Chent guide](https://github.com/Chent-AU/CS2-Surf-Mapping)).
- **Sandboxes place a few toys that work everywhere** and let district shape decide which move dominates (verified, [Game Developer](https://gamedeveloper.com/design/making-insomniac-s-i-spider-man-i-do-what-a-spider-can)).
- **Most games cap what input can add, not speed.** Gravity and air technique go past the cap. Chains that raise the cap are rare in first-person games (inferred, [s2disasm](https://github.com/sonicretro/s2disasm/blob/master/s2.asm), [bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c#L240-L275)).
- **Discovery feels earned** when the rule holds everywhere, a first accidental success can be repeated, and the timing window forgives (inferred, [Portal commentary](https://theportalwiki.com/wiki/Portal_developer_commentary)).
- **Failure stays cheap when the retry is seconds away.** With no respawn, that means a catch layer under every hard line (inferred, [postmortem](https://gamedeveloper.com/audio/postmortem-team-meat-s-i-super-meat-boy-i-)).
- **(a)** Build three-rung ladders in one courtyard from Lyghtfoot's own reach and jump: ledges ≤3.5 / 5.0–5.5 / 6.4–6.6 m, gaps ≤6 / 8.5–9.5 / 12–13 m, a catch layer under the top rung (inferred, [src/tuning.js](../src/tuning.js)).
- **(b)** Pick the **body limit**: every push adds less as speed rises, down to nothing at 18 m/s; gravity can still pass it. One physical rule; pushes taper only above 9 m/s, so a newcomer's run (9) and slide (12.5) are unchanged; and a ceiling for air strafing and kick chains, which have none today. Medium confidence; playtest 18 m/s against fog first (inferred, [src/movement.js](../src/movement.js)).

## 1. Parks put the hard line next to the easy one

New Zealand's guideline puts the beginner zone **next to** the advanced zone: riders stay out of fast paths but can watch skilled ones (verified, [Sport NZ](https://sportnz.org.nz/media/b1gjnvoy/250912_24914_skatepark-planning-and-design-guide.pdf)). Progression is **one element at several sizes**, such as roll-over mounds beside a tabletop (verified, same). Moving up a rung takes commitment, not a new skill (inferred).

A **line** is a run through several features; **flow** is spacing that lets a rider link them without stopping (verified, [PSDG](http://publicskateparkguide.org/?page_id=2062)). Quarters and banks sit at the ends of straights to return speed, sized to what they launch onto (verified, [FFRS](https://ffroller-skateboard.fr/download/1027/equipement/4845/mini-guide-federal-des-skateparks.pdf)). Hollyday calls hips and transitions the places that make speed, and judges a bowl by whether each full-speed run can take a new line (verified, [Juice](https://juicemagazine.com/home/?p=14237)). Some gaps only speed clears: BMX riders jump gaps too wide for skaters (verified, [PSDG](http://publicskateparkguide.org/?page_id=2062)).

THPS used forgiving physics in levels that were parks in disguise, and Free Skate dropped the timer (verified, [Killscreen](https://www.killscreen.com/worlds-collide-tony-hawks-pro-skater-2-and-style-skateboarding/)). OlliOlli World branches harder routes off a readable main line through one rail or lane (reported, [GameSpot](https://gamespot.com/articles/like-a-perfect-grind-olliolli-world-seeks-balance/1100-6499744/)). THPS lists each level's gaps and greys out undone ones (verified, [PowerPyx](https://www.powerpyx.com/tony-hawks-pro-skater-1-2-gap-locations-all-gaps/)). **Conflict:** that grey list is a soft marker (rule 5).

## 2. Movement maps grade sustained precision and the cost of a miss

People set tiers, not statistics. KZ Global grades 1–7 through an approval group; its own text says 1–6, then lists seven (verified, [KZ doc](https://raw.githubusercontent.com/Devruto/globalapi-doc/master/docs/nav.guides/map-approval.md)). CS2KZ grades 1–10, with and without checkpoints (verified, [CS2KZ API](https://api.cs2kz.org/maps?limit=1000)). Momentum Mod moderators set ten tiers after a week of public testing (verified, [Momentum](https://docs.momentum-mod.org/guide/map_submission/map_submission/)). Tempus rates TF2 soldier and demo separately; they differ on 81% of maps (verified, [Tempus API](https://tempus2.xyz/api/v0/maps/detailedList)). Surf data runs 1–7 (verified, [SurfHeaven API](https://api.surfheaven.eu/api/maps)). Defrag tier scale: not found.

| Knob | Easy | Hard | Source |
|---|---|---|---|
| Surf ramp angle | ~46°, curved ramps | ~68°, the holding limit at 66 tick | verified, [healeycodes](https://healeycodes.com/the-math-behind-counter-strike-surfing), [Momentum](https://docs.momentum-mod.org/guide/mapping/create_surf_ramps/) |
| Gap vs record band | well inside | KZT long-jump top tiers 6.9–7.2 m | verified, [GOKZ cfg](https://raw.githubusercontent.com/KZGlobalTeam/gokz/master/cfg/sourcemod/gokz/gokz-jumpstats-tiers.cfg) |
| Ground contact | unlimited | bhop blocks allow 0.08–0.1 s | verified, [GOKZ wiki](https://github.com/KZGlobalTeam/gokz/wiki/Mapping-API) |
| Speed windows | none | openings passable only within a speed band | verified, [Chent](https://github.com/Chent-AU/CS2-Surf-Mapping) |
| Rests | many | precision sustained throughout (KZ 6–7) | verified, [KZ doc](https://raw.githubusercontent.com/Devruto/globalapi-doc/master/docs/nav.guides/map-approval.md) |

**The cost of failure moves difficulty more than geometry.** The no-checkpoint tier equals the checkpoint tier or one above on 95–97% of CS2KZ courses, yet on three tier 4–5 KZ maps no-checkpoint completions are 1/18 to 1/53 of the others (inferred, [CS2KZ API](https://api.cs2kz.org/maps?limit=1000), [KZ Global API](https://kztimerglobal.com/api/v2.0/records/top?map_name=kz_ladderall&has_teleports=false&stage=0&modes_list_string=kz_timer&tickrate=128&limit=5000)).

Maps feel worth mastering when they are **deterministic, readable and quick to retry**. Bhop blocks that boosted players at random were replaced (verified, [Momentum blog](https://blog.momentum-mod.org/post/141225132564/bhop-block-fix-implemented)). Guessing-game difficulty gets called a gimmick (verified, [forum d/34](https://oldforums.momentum-mod.org/d/34)). One mapper notes reset buttons excuse crude fail boxes where geometry could drop you onto a lower line (verified, [forum d/66](https://oldforums.momentum-mod.org/d/66)). **Conflict:** KZ zones that disable checkpoints or jumping (verified, [GOKZ wiki](https://github.com/KZGlobalTeam/gokz/wiki/Mapping-API)) break rule 2.

## 3. Sandboxes place a few repeatable toys and vary the terrain

Ultrakill's sandbox offers resizable blocks, ramps, a tunable jump pad and hookpoints (verified, [wiki](https://ultrakill.wiki.gg/wiki/Spawner_Arm)). Breath of the Wild made nearly every wall climbable and added a glider to come down (verified, [Game Developer](https://gamedeveloper.com/design/5-design-lessons-learned-from-i-the-legend-of-zelda-breath-of-the-wild-i-)). Jusant gives every tool at the start and gets difficulty from layout (verified, [Game Developer](https://www.gamedeveloper.com/design/unlocking-the-catharsis-of-climbing-in-meditative-puzzler-jusant)). Spider-Man's districts change which swing dominates without changing a rule (verified, [Game Developer](https://gamedeveloper.com/design/making-insomniac-s-i-spider-man-i-do-what-a-spider-can)). Nintendo hid collectibles in the most striking landforms and let structures of different visibility pull players different ways (verified, [CEDEC translation](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)). Optional challenge sits off the main path: Titanfall 2 puts a collectible helmet on a floating rock in its training course's final area (verified, [Titanfall wiki](https://titanfall.wiki.gg/The_Pilot%27s_Gauntlet)). **Conflict:** Neon White's always-red doors are guidance colour (verified, [Game Developer](https://www.gamedeveloper.com/business/-neon-white-and-designing-for-player-creativity)).

## 4. Almost every game caps input, not speed

| Game | Adds | Keeps | Loses | Cap | Shown by | Source |
|---|---|---|---|---|---|---|
| Titanfall 2 | slide boost; wall run lifts to 10.7 m/s; kick 5.2 out, 5.8 up | slide-hop skips friction | slide ×0.7/s then −1.3 m/s² | none found; Respawn cites ~13.4 m/s top, 2× sprint (reported) | slide FOV ×1.1 | verified, [pilot_mp](https://github.com/Syampuuh/Titanfall2/blob/master/scripts/players/mp/pilot_mp.set), [pilot_base](https://github.com/Syampuuh/Titanfall2/blob/master/scripts/players/mp/pilot_base.set), [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right) |
| Tribes 2 / Ascend | gravity while skiing; jetpack | skiing has no friction | drag above 33 at 0.35/s (decay formula inferred from a descendant engine); uphill | soft 33, hard 68 (2.2×, 4.5× run); Ascend dropped its hard cap, kept flag-carrier drag | gauge, red at top (reported) | verified, [handbook](https://modding.tribes2wiki.com/03-content-recipes/armors.html), [kbmod](https://kbmod.com/2011/11/tribes-ascend-receives-first-major-patch-removes-speed-cap/), [patches](https://www.dodgesdomain.com/docs/information/patches/); reported, [Destructoid](https://destructoid.com/?p=89470) |
| Quake 3 / Source | air strafing: only speed along the push is capped | bhop skips landing friction | ground friction; walls | none in Quake 3; TF2 crops to 1.2× on each jump; Source clamps 88.9 m/s per axis | nothing | verified, [bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c#L240-L275), [tf_gamemovement](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/tf/tf_gamemovement.cpp#L1085-L1110), [movevars](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/movevars_shared.cpp) |
| Sonic 2 | slopes; spindash 1.3–2× top | ground speed above top | turning; air steering clamps to top | input top 6 px/frame; roll cap 2.67× | nothing found | verified, [s2disasm](https://github.com/sonicretro/s2disasm/blob/master/s2.asm) |
| Neon White | stacking card, parry and explosion boosts | air | ground friction | none found; bursts | none found | verified, [RTA doc](https://note.com/ottokou/n/n49590328d57a) |
| Bloodthief | slide boost; air dash to 50; slam-slide-jump 60–80 | air; vault returns best speed since ground | friction above 30 | soft cruise ~30 (2× walk) | HUD km/h | reported, [SpeedGuide](https://steamcommunity.com/sharedfiles/filedetails/?id=3587967522), [Impulse Gamer](https://www.impulsegamer.com/bloodthief-review/); [§A1](movement-references.md) |
| Mirror's Edge Catalyst | unbroken chaining; timed vaults | rolls, dashes | turning, uphill, big drops | no numbers published | Focus Shield | verified, [manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_xb1_en.pdf); [§B2](movement-references.md) |
| Pizza Tower | holding dash climbs Mach 1–4 | rolls, rails | turning drops to tier floor | **each tier raises the ceiling**: 8/12/16/20 | powers per tier | verified, [speedrun wiki](https://pizzatowerspeedrunning.wiki.gg/wiki/Speed) |
| THPS, SSX | landed tricks fill a meter | — | a bail empties it | full meter raises top speed or unlocks boost | meter | reported, [Gamepur](https://www.gamepur.com/guides/how-to-use-the-special-meter-in-tony-hawks-pro-skater-12), [Giant Bomb](https://giantbomb.com/wiki/Concepts/Uber_Trick_System) |
| Titanfall 1 | consecutive wall runs | — | — | rises to almost 2× sprint | — | reported, [Gameranx](https://gameranx.com/updates/id/20713/article/titanfall-raw-weapon-stats-decrypted-titan-health-and-speed-revealed/) |

**Conflict:** Titanfall 2's slide cooldown is 2.0 s in code but about 3 s per the speedrun glossary (verified, [R2Ronin](https://github.com/Fzzy2j/R2Ronin/blob/master/RoninDLL/fzzy/speedmod.cpp), [TF2SR](https://tf2sr.github.io/TF2SR-Wiki/docs/knowledge-base/glossary/TITANFALL%202%20Speedrun%20Glossary)).

The common shape is an **input cap with outside overflow** (inferred). id's code calls the capped air control correct "but feels bad", and shipped the uncapped one (verified, [bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c#L240-L275)). First-person chains raise current speed, almost never the cap (inferred). Speedometers appear where speed is the score; elsewhere FOV, particles or new powers show it (inferred).

## 5. Discoveries feel earned when the first success can be an accident

Teaching geometry makes the lesson the easy path and returns a miss to it. Mario 1-1's mushroom bounces off a pipe so the player gets it anyway, a beat added during development (verified, [Iwata Asks](https://iwataasks.nintendo.com/interviews/wii/nsmb/0/3)). Portal made stumbling dead-end, used moving pistons and a ladder because players rarely look up, and repeated lessons that didn't stick (verified, [commentary](https://theportalwiki.com/wiki/Portal_developer_commentary)).

Unfairness comes from rules that work only in some places and skips that happen by accident (inferred); Ultrakill fixes accidental out-of-bounds bugs and keeps fun deliberate tech (verified, [ITBS](https://intothebluesky.com/2020/12/19/interview-with-arsi-hakita-patala/)). Celeste forgives with 0.1 s coyote time and 0.06 s of speed kept after a wall hit (verified, [Player.cs](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs)). Lyghtfoot already matches it: 0.15 s jump buffer, 0.1 s coyote, 0.2 s wall coyote, 0.5 s kick buffer (verified, [src/tuning.js](../src/tuning.js)). Decide on player-found tech before release: Carmack's landing delay against strafe-jumping never reached normal jumps in shipped code (verified, [.plan](https://raw.githubusercontent.com/ESWAT/john-carmack-plan-archive/master/by_year/johnc_plan_1999.txt); inferred, [bg_pmove.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c)).

## 6. Failure stays cheap when the retry is seconds away

Team Meat cut lives and respawn time and kept the goal in view (verified, [postmortem](https://gamedeveloper.com/audio/postmortem-team-meat-s-i-super-meat-boy-i-)). Without respawns, failure becomes a lesser state: Jusant stops a fall at the last piton (verified, [Don't Nod](https://dont-nod.com/?p=6122)). Where a fall costs minutes, few finish: top achievements sit at 9.4% of owners for Getting Over It and 9.7% for Jump King (verified, [Steam API](https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=240720), [Steam API](https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=1061090); meanings inferred from names). In a 72-player study, designer checkpoints scored lowest on autonomy and curiosity, and more deaths meant less felt mastery (verified, [Cuerdo 2022](https://escholarship.org/uc/item/58z477g6)). In an open city a miss costs walk-back time plus lost height, minus speed kept (inferred). **Conflict:** Spider-Man turns wall hits into wall runs (verified, [The Ringer](https://www.theringer.com/2018/9/24/17895602/marvels-spider-man-swing-success)); without player input that breaks rule 1.

## What this means for Lyghtfoot

### Numbers from the build

All inferred from the source unless marked.

- **Fog.** 50% at about 20–30 m, 90% at 46–70 m. The shader thickens fog ×1.3 at the ground and thins it ×0.75 above 14 m, so street-level surfaces read to about 18–23 m and rooftop ones to 30–40 m. Lit surfaces get 28% less fog and read about 1.5× farther ([src/materials.js](../src/materials.js), [src/atmosphere.js](../src/atmosphere.js)).
- **Reach grows with speed.** A run up the wall gains 0.9 m plus 0.105 m per m/s of best speed since the ground, up to 2.7 m: reach is 5.8 m from a run, 6.2 m from slide speed, and 6.7 m needs 17.1 m/s ([src/tuning.js](../src/tuning.js)).
- **A flat jump lasts 0.82 s**, clearing 7.4 m at 9 m/s, 10.3 m at 12.5 and 13.9 m at 17.
- **Three adders have no limit today.** Each kick adds 1.9 m/s along the push. Each wall-run entry adds 1.5 m/s. Air strafing adds about 2 × (turn rate − 1.4 rad/s) m/s²: nothing below ~80°/s of turning, +2.9 m/s per jump at 180°/s ([src/movement.js](../src/movement.js)). On paper, six walls of the 4 m alley reach 20–29 m/s. Not measured.
- **Losses.** Landing without a buffered hop drops everything above 9 m/s in 0.06 s; each 8 ms late costs ~5%. A slide falls from 12.5 to 9 in 0.6 s.
- **Feel.** The view widens from 78° to 92° between 9 and 22 m/s (verified, [src/player.js](../src/player.js)). No audio yet (verified, [09-open-questions](../docs/09-open-questions.md)).

### (a) One courtyard, three players

| Element | Newcomer | Intermediate | Expert | Basis |
|---|---|---|---|---|
| Ledges side by side | ≤3.5 m (jump and pull-up reach 4.0) | 5.0–5.5 m (run up from a run reaches 5.8) | 6.4–6.6 m (needs 14.5–16.4 m/s carried in) | §1 ladders; §2 record band |
| Gaps, flat to flat | ≤6 m (a run clears 7.4) | 8.5–9.5 m (slide speed) | 12–13 m (needs ~15–16 m/s) | §1 speed-only gaps; §2 windows |
| End of every straight | wall-run panel ≥18 m over a floor | two walls at 90–135° for kicks | the same corner at speed into a run up | §1 speed return, hips |
| Slopes | short, low | 35° roofs | long 47° roofs above 14 m, where fog is thinnest | inferred |
| Under hard lines | — | catch layer ≤1 storey down, climbable back in ~10 s | same | §2 lower line; §6 |
| Loops | street pocket with 0.45–1.4 m vaults, looking up at the fast line | inner loop of corners | roof loop round a block without touching the street | §1 adjacency, loops |
| Lit perches | — | a real lamp or window off the main line, in view | the same perch by a harder way, or a skip | §3; lit reads 1.5× farther |
| Lesson spots | one per move near the start, exit leading back to the run-up, repeated in every district | — | — | §5 |

Every rung sits well short of its limit, because jumps at the edge of range read badly (verified, [Silli](https://www.slideshare.net/slideshow/e-silli-taome/5039380)). The top rungs are gated by speed under one rule; nothing is switched off. Do not transfer zone triggers (rule 2), a grey list of unfound lines or guidance colour (rule 5), or automatic wall runs (rule 1). A journal naming only lines already done is your call.

### (b) Three ways to build speed to a maximum

The chain: slide, strafed jump at a steady 180°/s turn, 0.5 s of wall run, kick. All figures inferred from [src/tuning.js](../src/tuning.js) and [src/movement.js](../src/movement.js).

| | Today | 1. Drag above cruise | 2. Flow tiers | 3. Body limit |
|---|---|---|---|---|
| Adds | slide +3.5 (to 13), wall entry +1.5, kick +1.9, strafing, downhill | same; slide cap removed | same, clamped at the tier cap | same pushes × f = (18 − v)/9, held between 0 and 1; gravity unscaled |
| Keeps | air, buffered hops, slide | same | same | same; wall run keeps speed |
| Loses | ground, walls, uphill, slide 0.55/s, wall run −1.5 m/s² above 10.5 | drag 0.8/s × (v − 13) replaces the wall-run decay | today's, plus a tier drop | today's, minus the wall-run decay |
| Cap | none | soft: excess over 13 halves every 0.87 s | clamp 13/15/17/19 after 0/3/6/10 links; a break drops one tier | pushes fade to zero at 18; gravity can pass |
| Chain reaches | 18.0, then +1.9 per kick | 17.1 | 15 | 15.4 |
| Afterwards, hops only | holds | 14.8 at 1 s, 13.8 at 2 s | holds until a break | holds; strafing reaches 17 in 2.5 s |
| Six alley walls | 20–29 | 17–21 | farmable to 19 | 17.5 |
| Newcomer, 9–13 | slide to 12.5; 0.6 s to 9; held by hops | unchanged | unchanged | unchanged, except a kick at 10.5 adds 1.6, not 1.9 |
| Feel without HUD | FOV | wind is the drag | needs a tier signal | push sounds thin as f falls |
| Rules | no maximum | 1, 2, 3, 5 ✓; 4 strained by a new loss on all fast motion | 1, 2 ✓; 3 ✗, an unseen counter; 4, 5 strained | all five ✓ |
| Fog at the top | none | ~17: 1.0–1.6 s | 19: 1.0–1.4 s | 18: 1.0–1.5 s street, 1.7–2.2 s roofs |

Design 1's drag must beat the strongest adder: wall run plus kick pushes it to 21. Design 2 needs a link window (0.6 s) and break rules (0.15 s standing, or a wall hit costing 30%), and alternating two walls farms it.

**The wall run should not pull a faster player down to 10.5.** That is a second ceiling that exists only on walls, and it costs the fastest entry most (inferred). Keep its lift for slow entries. **Air strafing needs a ceiling**, because it gains without end today.

**Pick design 3.**
- It extends an idea the game already has: legs hold less speed uphill ([03-movement](../docs/03-movement.md)). Now limbs add less the faster you go.
- It closes all three unbounded adders and adds no new loss, so rule 4 holds.
- A newcomer's run (9) and slide (12.5) are unchanged. Pushes taper from 9: a kick at 10.5 adds 1.6, at 12.5 adds 1.2.
- Gravity becomes the level's tool. Only long slopes pass 18, and you choose where: above 14 m, where fog reads farthest. A slide entered at 12.5 m/s down a 47° roof 20 m across (29 m of slope) ends near 21 m/s; 20 m of slope gives about 19.
- Changes: one new constant (18) scaling `slideBoost`, `wallRunEntryBoost`, the wall-run lift, `wallJumpInput` and `airCap`. Remove `slideBoostCap` and `wallRunDecay`. Move full FOV widening from 22 to 18 m/s. Run, gravity, jump, kick out and up, climb and reach stay as they are.
- Weaknesses: slide-hopping alone also reaches ~17, so variety earns nothing extra; slope speed above 18 is kept by hops until a mistake. Both are tolerable without a score.

**Playtest first.** Before changing anything, add a dev-only speed readout and measure today's gain per kick, per wall-run entry and per strafed hop in the alley. Then build design 3 and compare tops of 16 and 18 in alley fog, with players who know the level and players who don't. Count wall hits at speed.

**Confidence.** High that today's kicks and wall-run entries stack without limit (read in code). Medium on how much they add (not measured). Medium that design 3 is the right shape. Low on 18 as the exact top: the look-ahead a player needs is a judgement, not sourced.
