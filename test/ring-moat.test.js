// The moat, its bridges and stairs, and the two ways from the canal into it.
import { Breakables } from '../src/breakables.js';
import { level, world, stand, run, follow, reach, check, section, finish, near, where, f, EAST, NORTH, SOUTH } from './harness.js';
import { CULVERTS } from '../src/world/ring/moat.js';
import { CANAL } from '../src/world/east.js';

section(() => {
  // Each flight of water stairs is walked from the bed to the street.
  const flights = [
    ['north', [1.5, -166.4], [[-5.4, -166.4], [-5.4, -169.5]], (p) => p.pz < -168],
    ['east', [119.4, -112.5], [[119.4, -119.4], [122.5, -119.4]], (p) => p.px > 121],
    ['west', [-119.4, 4.5], [[-119.4, -2.4], [-122.5, -2.4]], (p) => p.px < -121],
    ['south', [25.5, 25.4], [[18.6, 25.4], [18.6, 28.5]], (p) => p.pz > 27],
  ];
  for (const [name, [x, z], route, out] of flights) {
    const p = stand(x, -4, z);
    const up = follow(p, route, 8);
    check(`moat bed -> water stairs -> the ring street, on the ${name} side`, up && near(p.py, 0) && out(p), where(p));
  }
});

section(() => {
  // A bridge's parapet is low enough to go over at a run, and the moat is under it.
  const p = stand(-13, 0, -160);
  check('north bridge -> over its parapet -> the moat bed', reach(p, 4, () => ({ yaw: EAST, forward: 1 }), -4, (pl) => pl.px > -9.5), where(p));
});

section(() => {
  // The canal's head: boards across the arch the water came in by. They stop a walker;
  // once broken, the way runs under the lane and the old wall to the moat.
  const things = new Breakables(world, level.breakables);
  const x = CULVERTS.x;
  const shut = stand(x, CANAL.floor, -134);
  run(shut, 3, () => ({ yaw: NORTH, forward: 1 }));
  check('the boards across the canal\'s head stop whoever walks at them', shut.pz > -137.2, where(shut));
  things.breakAll();
  const p = stand(x, CANAL.floor, -134);
  const through = follow(p, [[x, -151], [x, -156]], 8);
  check('canal head -> through the broken boards -> under the wall -> the moat', through && near(p.py, -4), where(p));
  things.restore();
});

section(() => {
  // The canal's foot: an iron grate hanging in the arch, with room under it for a slide
  // and for nothing else.
  const x = CULVERTS.x;
  const walker = stand(x, CANAL.floor, -20);
  run(walker, 4, () => ({ yaw: SOUTH, forward: 1 }));
  check('the grate at the canal\'s foot stops whoever walks at it', walker.pz < -4, where(walker));
  const p = stand(x, CANAL.floor, -20);
  const out = reach(p, 6, (t, pl) => ({ yaw: SOUTH, forward: 1, crouchHeld: pl.pz > -9 && pl.pz < -1.5 }), -4, (pl) => pl.pz > 12.6);
  check('canal foot -> a slide under the grate -> under the wall -> the moat', out, where(p));
});

finish();
