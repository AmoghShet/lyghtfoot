# Vision

Lyghtfoot is a first-person game about moving fast through a dense gothic city at night. It runs in a browser and is hosted as a static page.

## What it is

- **Movement is the game.** Running, sliding, wall-running, running up walls, kicking between walls and pulling up onto ledges. Speed and momentum matter more than anything else.
- **Pure flow.** There is no clock, no chase and no pressure system making you go fast. Going fast is the reward.
- **Skill expression.** The game never plays a move for you. If you want to do something difficult, it lets you, and it is on you to pull it off. A newcomer should still be able to get around.
- **Exploration by trying.** There are no markers, no highlighted routes and no guidance colour. You look at a place, wonder whether you can get there, and find out.
- **A dense world.** The city should feel large because it is layered and interlinked, with many routes through the same space, in the way Bloodborne's city is.
- **Fog is part of it.** Heavy fog limits what you can see. Knowing the city well enough to move through it at speed is a skill the player earns.

## What it is not

- Not a combat game. The sword stays in hand, but its job is not fighting enemies. Its use is breaking things: doors to get in, and anything loose and wooden in the way of a run.
- Not a recreation of any existing game. It takes a genre and some mechanics, never another game's names, characters, art or levels.
- Not finished. There is no objective yet. The current build exists to get movement and level design right first.

## References

- **Bloodborne**, for the atmosphere and for how a small, layered map can feel enormous.
- **Bloodthief**, for speed, momentum and a sword that belongs to the movement.
- **Mirror's Edge**, for first-person flow.

The research behind how these games work is summarised in [07-research.md](07-research.md).

## Principles that have come out of playtesting

These were learned the hard way and should hold for everything built from here.

1. **Rules must be consistent.** If the player can run up a vertical wall, a slope must let them do at least as much. No mechanic is switched off to solve a level-building problem. When a level needs a boundary, build a boundary.
2. **Limits should feel physical.** Slower uphill, a wall climb that ends when gravity wins: these are welcome because one idea explains all of them.
3. **Nothing automatic.** No held-button hopping, no camera that turns by itself. Assists that forgive timing are fine; assists that perform the move are not.
4. **What looks solid is solid.** The level is built from shapes that are both drawn and collided with. Fine trim that would only snag a moving player is drawn without collision.
5. **Momentum is kept, not scrubbed.** A pull-up hands back the speed you carried into it. A slope wears speed down gradually. Hitting a wall is what costs you.

## Platforms

Desktop browsers with keyboard and mouse, phones and tablets with touch, and controllers on either. See [05-controls.md](05-controls.md).
