import * as THREE from 'three';
import { FOG } from './atmosphere.js';

// What cannot be seen is not drawn. three.js already leaves out whatever lies outside
// the view. This leaves out what the fog has hidden: a chunk of the world is drawn only
// while some part of it is nearer than the distance at which the thinnest fog in use,
// the fog above the roofs, has covered all but a hundredth of what is behind it.
// A lit window keeps a little of its light at any distance (see FOG.lit), so a chunk left
// out this way takes its farthest lights with it: at that range each is a pixel or two.
const HIDDEN = 0.99;
const REACH = Math.pow(-Math.log(1 - HIDDEN), 1 / FOG.power) / FOG.high;

export function createCulling(views) {
  const boxes = views.map((view) => new THREE.Box3().setFromObject(view));
  return (camera, density) => {
    const far = REACH / density;
    for (let i = 0; i < views.length; i++) views[i].visible = boxes[i].distanceToPoint(camera.position) <= far;
  };
}
