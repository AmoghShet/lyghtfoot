# Movement

Movement is physics-driven: the player is a box with a position and a velocity, advanced 120 times a second, with no body animation driving it. Every number below lives in `src/tuning.js` and is a starting value that has been tuned by play.

## Surfaces

Every surface is one of two things.

- **Ground:** anything tilted up to 60° from flat. You stand and run on it.
- **Wall:** anything steeper. You run along it, run up it and kick off it.

There is no third kind of surface. An earlier build had a "too steep to stand on" class in between, used to keep the player off a roof; it was removed because it broke the game's own logic.

## On the ground

| | Value |
|---|---|
| Run speed on the flat | 9 m/s |
| Time to full speed | about 0.1 s |
| Stop from full speed | about 0.4 s |
| Step-up without jumping | 0.35 m |

Speed is measured along the ground. Uphill, legs hold less of it the steeper the incline, falling to nothing at 60°, where ground becomes wall:

| Incline | Speed held |
|---|---|
| Flat | 9.0 m/s |
| 35° (timber roofs) | 6.4 m/s |
| 47° (cathedral roof) | 3.6 m/s |
| 60° | 0 |

Downhill and across a slope you keep full speed. Speed carried onto a slope above what legs can hold is not removed at once: gravity along the slope wears it down. Running onto a ramp keeps your speed; running into a wall loses it.

## Jump

- Height 1.7 m, hang time about 0.8 s.
- Upward speed from running up a slope adds to the jump.
- A jump pressed up to 0.15 s before landing still counts. Landing a jump inside that window keeps all your speed; pressing late costs what friction took meanwhile.
- A jump is allowed for 0.1 s after running off an edge.
- One press, one jump. Holding the button does nothing.

## Slide

Press slide while moving at 6 m/s or more, and hold it to keep sliding. Pressed at any time in the air, it starts the slide on landing.

- **One press, one slide.** The press is spent when you jump out of the slide. Slide still held from before that jump starts nothing on the next landing: the landing is taken in a crouch, at a crouch's 3.5 m/s, even if jump is pressed in perfect time. So a chain of slide-hops wants slide let go and pressed again in each jump; it cannot be done by holding slide down and pressing jump.
- A slide that leaves the ground without a jump (off a kerb, over an edge) is the same slide when it lands.
- **Pressed in the air, slide pulls you down:** 4 m/s at once, once per time off the ground, and for as long as it stays held in that fall gravity pulls one and a half times as hard. From the top of a running jump the ground comes in 0.22 s instead of 0.39 s; a 6 m drop takes 0.53 s instead of 0.77 s. It brings the ground sooner and adds nothing to the slide: pressed at the top of a jump or just before landing, the slide comes out the same.
- **A landing into a slide carries the fall into it.** The slide's push goes to the run (9 m/s becomes 12.5), and the downward speed is turned along the ground beside it. That downward speed is counted as what the height fallen gives under plain gravity, never more, so the slide key in the air cannot add to it. A jump from a run lands sliding at just under 15 m/s; a 6 m drop at a run, at just under 20. Pressed while still rising, the key cuts the jump short and the slide gets less (about 13 m/s). Turned as it is, the same fall would add less speed the faster the run (2 m/s at 14, 1 at 30). So above 12.5 m/s, the speed of a slide from a run, the fall is counted for more: by (speed / 12.5) to the power `landingRise`, 0.8. At or below 12.5 nothing changes. A drop at speed gains by the same rule: 6 m at 20 m/s lands at 30 (25 on the bare turn), 3 m at 30 lands at 37.
- **Building speed by rhythm.** The fall is turned along the ground at the landing itself, so a jump pressed in the 0.15 s before landing takes all of it and pays no friction. Slide pressed in each jump, jump pressed before each landing: just under 15 m/s after one hop, 20.6 after three, 31 after six, 63 after twelve, and each hop adds more than the one before (2.7 m/s, then 3.0, 3.3, up to 5.8 at the eleventh). There is no ceiling. A jump pressed after the landing pays the slide's friction for the wait, which grows with speed. A tenth of a second late: 30 m/s after eight hops. 0.15 s late: 1.3 m/s a hop rising to 1.6, 22 after five hops, 30 after ten, 40 after sixteen. A quarter of a second late it creeps: 20 after ten hops.
- Adds 3.5 m/s on entry, up to 13 m/s, at most once every 1.5 s.
- Very little friction, and real gravity along the slope: downhill slides speed up, uphill slides die.
- Ends when you let go or drop below 3.5 m/s.

## In the air

- You can only add speed in the direction you push up to 2 m/s, so pushing forward in a jump adds nothing, strafing while turning gains speed, and pushing back brakes hard.
- Velocity also turns toward the direction you push without changing its size.

## Wall run

Jump while running beside a wall within about 0.6 m, at 4 m/s or more. It starts with only forward held.

- Lasts 1.75 s and pulls you to 10.5 m/s along the wall.
- A gentle arc that ends about level with where it began.
- Needs wall from shin to head to start, and only underfoot to continue.
- The wall must carry on at least 1.2 m ahead for a run to start, so a door jamb or a pillar does not catch a player who jumps beside it.
- Jumping off sends you away from the wall and up.
- The same wall cannot be run on again until you touch the ground or another wall.

## Run up a wall

Look at a wall (within about 40° of square), hold forward and jump. It works from a standstill.

- Carries you above where the jump alone would have peaked: 0.9 m, plus more for the speed you brought, up to 2.7 m.
- Climbs at 6.5 m/s.
- A wall that leans back lets the same effort go a little further.
- Once per time off the ground, unless you kick off another wall in between.

## Wall kick

Jump in the air next to any wall.

- Always pushes you away from the wall (6.5 m/s) and up (7.5 m/s), keeping any speed along the wall, wherever you are looking.
- A jump pressed in the air waits up to half a second for the next wall and fires when you reach it. Between two facing walls, tapping jump is enough to climb.
- For 0.45 s after a kick, pushing back toward that wall is ignored, so holding forward cannot cancel it.
- The same wall cannot be kicked twice in a row, nor run up again after a kick off it, however it is approached. (Until 31 December 2026 a wall met at a slant was taken for a different wall each time, and one flat wall could be scaled without end by running up it and kicking off it in turn.)
- A press kicks, even where holding forward alone would have pulled up or run up the wall. To climb, hold forward and do not press jump.
- The one case where it does not: in the air, looking at a wall head on and pushing forward at a ledge within reach, the press is kept for the ledge's top (see the ledge catch below).

## Pull up and vault

Hold forward at a wall whose top is within 2.3 m above your feet.

- Fast: about a quarter of a second for a full-height pull-up.
- Hands back the best speed you held since you were last on the ground.
- Obstacles between 0.45 m and 1.4 m are vaulted from a run.
- A ledge is grabbed from 0.3 m, along the way you are pushing, once its top is 0.45 m or more above your feet.

### The ledge catch

For a hop that comes up a little short of a ledge. All of it holds only in the air, pushing forward, looking at the wall head on (within 15 degrees of square) and closing on it at 6 m/s or more.

- The ledge is caught from 0.7 m out, square to the wall. A wall can be kicked from 0.5 m, so the catch comes first.
- It is caught only if the fall as it stands would meet the face below the top. A hop that is going to clear the ledge is left to land on it, with the slide and its boost. So is a fall that will land on the ground in front of it.
- However little the fall is short by, it is caught at once. (Before, a fall that met the face less than 0.45 m below the top stopped dead there and dropped until the top was 0.45 m up.)
- A jump pressed for the landing, up to half a second before the catch or at any time on the way up, is made from the ledge's top. It is not spent on a kick off the face.
- From the side nothing has changed: the pull-up starts at 0.3 m, and a wall met at a slant is still run along.
- Not pushing forward, or at a wall whose top is out of reach, a press kicks as before.
- The numbers are `mantleCatch`, `mantleCatchLook` and `mantleCatchSpeed` in `src/tuning.js`.

## Reach

How high the player can get from a standing surface, which every level has to respect:

| Method | Reach above the feet |
|---|---|
| Jump and pull up, no run-up | about 4.0 m |
| Jump, run up the wall, pull up | 4.9 m standing, up to 6.7 m at speed |

## Where speed comes from

A hop alone does not add speed; well-timed hops only keep it. Speed is added by a landing into a slide (above), the slide boost, sliding downhill, a wall run and the jump off it, wall kicks, and strafing in the air. There is no top speed, and moves do not yet stack toward one. See [09-open-questions.md](09-open-questions.md).

## Camera feedback

- Footfalls: 2.5 a second at a full run, each dropping the view quickly and letting it rise slowly.
- Lean of 15° away from a wall being run on, with a slightly wider view.
- A dip on landing, scaled to the fall.
- The view widens with speed above run speed.
- A blow landing kicks the view down and shudders it, more for a bigger thing broken.
- Above 12 m/s (the top of a slide from a run) the motes in the air draw out into faint short streaks, each reaching from the mote back toward the eye: about 7 cm at 12.5 m/s, 20 cm at 15 m/s, 53 cm at 22 m/s. There are no speed lines on the picture.

## Analog input

With a stick, forward and back count as held (for a run-up, a pull-up, or ending a wall run) only when the stick is pushed past 30% of its travel. Below that the stick still moves the player, slowly, but triggers nothing. Keys are always all or nothing.

## Sliding through things

Sliding at 15 m/s and over (`ramSpeed`), a body goes through anything the sword could break, without a stroke. Only a slide does it: on foot or in the air a thing in the way is a thing in the way, at any speed. Each thing costs a share of speed: 8% plus 6% for each unit of the thing's weight (about 0.85 for a bench or a barrel, 1 for a crate or a door, 1.1 for a table, 1.5 for a booth): between an eighth and a sixth in all. A slide from a run gives 12.5 m/s, so it takes a slope or a drop into the slide to get there. Things underneath are slid over, not through.

