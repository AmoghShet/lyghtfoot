import { mass } from './plan.js';

// The east side of the ring. Blocked out: every mass at its size and height, none dressed.
export function buildEast(L) {
  L.roughly(() => blockout(L));
}

function blockout(L) {
  for (const [x0, z0, x1, z1, h] of [
    [128, -167, 146, -138, 13], [152, -171, 168, -138, 13], [128, -122, 146, -96, 13], [152, -122, 168, -94, 13], [128, -92, 146, -70, 12], [152, -90, 168, -70, 12],
    [152, -66, 168, -46, 14], [152, -42, 168, -22, 14], [128, -14, 146, 6, 12], [128, 10, 146, 30, 10], [152, -14, 168, 6, 12], [152, 10, 168, 30, 10],
  ]) mass(L, [x0, z0, x1, z1], h, 'brick');
  mass(L, [142, -50, 151, -41], 25, 'timber');      // the crane
  // Houses on the east gate's bridge.
  mass(L, [108, -136, 119, -133], 7, 'timber');
  mass(L, [108, -127, 119, -124], 7, 'timber');
}
