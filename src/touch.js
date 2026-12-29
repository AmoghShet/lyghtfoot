const STICK_TRAVEL = 56;   // px of thumb travel for full deflection
const STICK_DEAD = 0.18;
const LOOK_RATE = 0.0052;  // radians per px dragged

// On-screen controls for phones and tablets. Left side of the screen is a movement stick
// that appears wherever the thumb lands; the right side is drag-to-look; buttons sit under
// the right thumb. Each finger is tracked by its own pointer, so they all work at once.
export class TouchControls {
  constructor(root, player, sword) {
    root.hidden = false;
    const stickZone = root.querySelector('.stick-zone');
    const ring = root.querySelector('.ring');
    const knob = root.querySelector('.knob');
    const lookZone = root.querySelector('.look-zone');

    let stickId = null, originX = 0, originY = 0;
    const steer = (e) => {
      if (e.pointerId !== stickId) return;
      let dx = (e.clientX - originX) / STICK_TRAVEL, dy = (e.clientY - originY) / STICK_TRAVEL;
      const l = Math.hypot(dx, dy);
      if (l > 1) {
        dx /= l;
        dy /= l;
      }
      knob.style.transform = `translate(${dx * STICK_TRAVEL}px, ${dy * STICK_TRAVEL}px)`;
      player.pad.forward = l > STICK_DEAD ? -dy : 0;
      player.pad.strafe = l > STICK_DEAD ? dx : 0;
    };
    const release = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      ring.hidden = true;
      player.pad.forward = player.pad.strafe = 0;
    };
    stickZone.addEventListener('pointerdown', (e) => {
      if (stickId !== null) return;
      stickId = e.pointerId;
      originX = e.clientX;
      originY = e.clientY;
      stickZone.setPointerCapture(e.pointerId);
      ring.style.left = `${originX}px`;
      ring.style.top = `${originY}px`;
      ring.hidden = false;
      steer(e);
    });
    stickZone.addEventListener('pointermove', steer);
    stickZone.addEventListener('pointerup', release);
    stickZone.addEventListener('pointercancel', release);

    let lookId = null, lastX = 0, lastY = 0;
    lookZone.addEventListener('pointerdown', (e) => {
      if (lookId !== null) return;
      lookId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      lookZone.setPointerCapture(e.pointerId);
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookId) return;
      player.look((e.clientX - lastX) * LOOK_RATE, (e.clientY - lastY) * LOOK_RATE);
      lastX = e.clientX;
      lastY = e.clientY;
    });
    const endLook = (e) => {
      if (e.pointerId === lookId) lookId = null;
    };
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    const button = (name) => {
      const el = root.querySelector(`[data-act="${name}"]`);
      if (!el) throw new Error(`Touch button "${name}" is missing from the page`);
      return el;
    };
    button('jump').addEventListener('pointerdown', () => player.pressJump());
    button('swing').addEventListener('pointerdown', () => sword.swing());
    button('restart').addEventListener('pointerdown', () => player.respawn());

    const slide = button('slide');
    slide.addEventListener('pointerdown', (e) => {
      slide.setPointerCapture(e.pointerId);
      player.pad.crouch = true;
    });
    const stand = () => {
      player.pad.crouch = false;
    };
    slide.addEventListener('pointerup', stand);
    slide.addEventListener('pointercancel', stand);
  }
}
