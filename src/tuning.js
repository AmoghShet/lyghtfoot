// Every movement feel knob lives here. Units are metres and seconds.
export const TUNING = {
  tick: 1 / 120,

  hullHalf: 0.3,
  standHeight: 1.8,
  crouchHeight: 1.0,
  eyeStand: 1.62,
  eyeCrouch: 0.86,

  gravity: 20,
  // Every surface is one of two things. Its normal's upward part at or above this
  // (60 degrees from flat or gentler) is ground: you stand and run on it. Anything
  // steeper is a wall: you run along it, run up it and kick off it.
  walkableY: 0.5,
  groundProbe: 0.04,
  stepHeight: 0.35,

  groundSpeed: 9,
  // How sharply running speed falls off uphill. Legs hold all of it on the flat and none
  // of it at the incline where ground becomes wall; higher keeps more on gentle slopes.
  slopeFalloff: 3,
  groundAccel: 10,
  friction: 6,
  stopSpeed: 2.5,
  crouchSpeed: 3.5,

  // Air control is Source-style: you can only add speed along the wish direction up to
  // airCap, so strafing while turning gains speed and pressing back brakes.
  airCap: 2,
  airAccel: 10,
  // On top of that, velocity turns toward the wish direction without changing speed.
  airSteer: 1.4,

  jumpSpeed: 8.2,
  // A jump pressed this long before landing still counts. Landing a jump inside it
  // keeps all your speed; pressing late costs you what friction took meanwhile.
  stickHold: 0.3,            // how far a stick must be pushed for forward or back to count as held
  jumpBuffer: 0.15,
  coyote: 0.1,

  slideEnterSpeed: 6,
  // Slide pressed in the air pulls down by this much at once, once per time off the
  // ground, so that the press is felt when it is made and not only on landing. While it
  // stays held for the rest of that fall, gravity pulls this many times as hard. It
  // brings the ground sooner and adds nothing to the slide, which takes from a fall only
  // what the height gave it.
  slideDive: 4,
  slideFall: 1.5,
  // A landing into a slide turns the fall along the ground. Turned as it is, the same
  // fall adds less speed the faster the run. So above the speed of a slide from a run
  // the fall is counted for more, by (speed / that speed) to this power. 0 is the bare
  // turn, each landing adding less than the last; 0.5 keeps each about the same; above
  // that each adds more than the last.
  landingRise: 0.8,
  slideMinSpeed: 3.5,
  slideFriction: 0.55,
  slideBoost: 3.5,
  slideBoostCap: 13,
  slideBoostCooldown: 1.5,

  wallReach: 0.5,
  // A wall this close to either side is caught when jumping alongside it.
  wallGrabReach: 0.6,
  wallMinHeight: 0.25,
  wallStickSpeed: 3,
  wallRunMinSpeed: 4,
  wallRunMinAhead: 1.2,      // a wall must carry on at least this far ahead to be run on: not a door jamb or a pillar
  // Approaches more head-on than this run up the wall instead of along it
  // (1 = straight at it, 0 = alongside).
  wallRunMaxInto: 0.9,
  wallRunSpeed: 10.5,
  wallRunAccel: 30,
  wallRunDecay: 1.5,
  wallRunEntryBoost: 1.5,
  // Share of approach speed a wall run keeps even when the wall was met at an angle.
  wallRunEntryKeep: 0.8,
  wallRunEntryUpMax: 3,
  wallRunTime: 1.75,
  wallRunGravityScale: 0.75,
  wallRunGravityRamp: 1,
  wallRunMaxSink: 1.2,
  wallCoyote: 0.2,

  // Jumping off a wall: away from its face and up, wherever you are looking, plus a
  // nudge the way you are pushing.
  wallJumpOut: 6.5,
  wallJumpUp: 7.5,
  wallJumpInput: 1.9,
  // A jump pressed in the air waits this long for a wall to arrive, so tapping jump
  // between two walls kicks off each one as you reach it.
  wallKickBuffer: 0.5,
  // After a wall jump, pushing back toward that wall is ignored for this long.
  wallJumpLock: 0.45,

  // Running up a wall: look at it, hold forward, jump. It works from a standstill; the
  // speed carried into the jump adds height.
  // The run-up carries you this far above where the jump alone would have peaked,
  // climbing at climbRunSpeed. A wall that leans back lets the same effort go further.
  climbGain: 0.9,
  climbGainPerSpeed: 0.105,
  climbGainMax: 2.7,
  climbRunSpeed: 6.5,
  // How squarely the view must face the wall (1 = dead on) to run up it, not along it.
  climbLookMin: 0.75,

  mantleReach: 2.3,
  mantleMin: 0.45,
  vaultMax: 1.4,
  mantleDepth: 0.5,
  // A ledge is grabbed from this far along the way the player is pushing.
  mantleGrab: 0.3,
  // In the air, looking at the wall head on and closing on it at mantleCatchSpeed or
  // more, a ledge the fall would come up short of is caught from this far out, square to
  // the wall. It is further than a wall can be kicked from (wallReach), so a jump pressed
  // on the way in is not spent on a kick off the face: it is made from the ledge's top.
  mantleCatch: 0.7,
  mantleCatchSpeed: 6,
  // How squarely the view must face the wall for that (0.966 is within 15 degrees).
  mantleCatchLook: 0.966,
  mantleBase: 0.1,
  mantlePerMetre: 0.07,
  // A pull-up hands back the best speed held since last standing on the ground.
  mantleExitMin: 4,

  // Moving this fast, a body goes through things a sword could break without a stroke.
  // No run or slide on the level reaches it (a slide gives 12.5 m/s); it takes a slope
  // or a drop. Each thing run through costs this share of speed, plus more for its weight
  // (about 0.85 for a bench or a barrel, 1 for a crate or a door, 1.5 for a booth).
  ramSpeed: 15,
  ramCost: 0.08,
  ramCostPerWeight: 0.06,

};
