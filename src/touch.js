const STICK_TRAVEL = 56;   // px of thumb travel for full deflection
const STICK_DEAD = 0.1;    // share of the travel ignored around where the thumb landed
const LOOK_RATE = 0.0065;  // radians per px dragged across
const LOOK_RATE_UP = 0.0046;
const BUTTON_SLOP = 16;    // px a thumb may shift on a button before it starts to turn the view
const JUMP_BUZZ = 15;      // ms of vibration on a jump press, where the device offers it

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
      let dx = e.clientX - originX, dy = e.clientY - originY;
      const reach = Math.hypot(dx, dy);
      // Past full travel the base follows the thumb, so reversing takes effect at once.
      if (reach > STICK_TRAVEL) {
        originX += dx * (1 - STICK_TRAVEL / reach);
        originY += dy * (1 - STICK_TRAVEL / reach);
        dx = e.clientX - originX;
        dy = e.clientY - originY;
        ring.style.left = `${originX}px`;
        ring.style.top = `${originY}px`;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const d = Math.min(1, reach / STICK_TRAVEL);
      const push = d <= STICK_DEAD ? 0 : (d - STICK_DEAD) / (1 - STICK_DEAD);
      input.touch.forward = reach > 0 ? (-dy / Math.min(reach, STICK_TRAVEL)) * push : 0;
      input.touch.strafe = reach > 0 ? (dx / Math.min(reach, STICK_TRAVEL)) * push : 0;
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
      knob.style.transform = 'translate(0px, 0px)';
      ring.hidden = false;
    });
    stickZone.addEventListener('pointermove', steer);
    stickZone.addEventListener('pointerup', release);
    stickZone.addEventListener('pointercancel', release);

    // Dragging turns the view. The buttons are look surfaces too, so the thumb that has
    // just pressed Jump can keep steering without lifting; on a button the first few px
    // are ignored, so a press alone never nudges the view.
    const dragToLook = (el, slop) => {
      let id = null, lastX = 0, lastY = 0, slack = 0;
      el.addEventListener('pointerdown', (e) => {
        if (id !== null) return;
        id = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        slack = slop;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return;
        // The browser may fold several movements into one event; take each in turn.
        const moves = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const m of moves.length ? moves : [e]) {
          const dx = m.clientX - lastX, dy = m.clientY - lastY;
          lastX = m.clientX;
          lastY = m.clientY;
          // Only the part of a movement beyond the slack turns the view.
          const moved = Math.hypot(dx, dy);
          const used = Math.min(slack, moved);
          slack -= used;
          if (moved === used) continue;
          const share = (moved - used) / moved;
          input.look(dx * share * LOOK_RATE, dy * share * LOOK_RATE_UP);
        }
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
    dragToLook(lookZone, 0);
    for (const el of [jump, slide, swing]) dragToLook(el, BUTTON_SLOP);

    jump.addEventListener('pointerdown', () => {
      input.press('jump');
      if (navigator.vibrate) navigator.vibrate(JUMP_BUZZ);
    });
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
