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
