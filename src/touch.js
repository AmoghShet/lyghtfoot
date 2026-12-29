const STICK_TRAVEL = 56;   // px of thumb travel for full deflection
const STICK_DEAD = 0.18;
const LOOK_RATE = 0.0052;  // radians per px dragged

// On-screen controls for phones and tablets, shown only while touch is the device in use.
// The left side of the screen is a movement stick that appears wherever the thumb lands;
// the right side is drag-to-look; buttons sit under the right thumb. Each finger is
// tracked by its own pointer, so they all work at once.
export class TouchControls {
  constructor(root, input) {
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
      input.touch.forward = l > STICK_DEAD ? -dy : 0;
      input.touch.strafe = l > STICK_DEAD ? dx : 0;
    };
    const release = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      ring.hidden = true;
      input.touch.forward = input.touch.strafe = 0;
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

    // Dragging turns the view. The buttons are look surfaces too, so the thumb that has
    // just pressed Jump can keep steering without lifting.
    const dragToLook = (el) => {
      let id = null, lastX = 0, lastY = 0;
      el.addEventListener('pointerdown', (e) => {
        if (id !== null) return;
        id = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return;
        input.look((e.clientX - lastX) * LOOK_RATE, (e.clientY - lastY) * LOOK_RATE);
        lastX = e.clientX;
        lastY = e.clientY;
      });
      const end = (e) => {
        if (e.pointerId === id) id = null;
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    };

    const button = (name) => {
      const el = root.querySelector(`[data-act="${name}"]`);
      if (!el) throw new Error(`Touch button "${name}" is missing from the page`);
      return el;
    };
    const jump = button('jump'), slide = button('slide'), swing = button('swing');
    for (const el of [lookZone, jump, slide, swing]) dragToLook(el);

    jump.addEventListener('pointerdown', () => input.press('jump'));
    swing.addEventListener('pointerdown', () => input.press('swing'));
    button('restart').addEventListener('pointerdown', () => input.press('restart'));
    button('menu').addEventListener('pointerdown', () => input.press('pause'));

    slide.addEventListener('pointerdown', () => {
      input.touch.crouch = true;
    });
    const stand = () => {
      input.touch.crouch = false;
    };
    slide.addEventListener('pointerup', stand);
    slide.addEventListener('pointercancel', stand);
  }
}
