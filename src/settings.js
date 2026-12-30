// The player's own preferences, kept between visits.
const KEY = 'lyghtfoot.settings';
const LOOK_STEP = 1.15, LOOK_MIN = 0.3, LOOK_MAX = 3;

function read() {
  const base = { look: 1, invertY: false };
  // A browser may refuse a page its storage (private windows do); the defaults then stand.
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return base;
  }
}

export const settings = read();

function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Refused storage: the choice lasts until the page is closed.
  }
}

export function changeLookSpeed(direction) {
  settings.look = Math.min(LOOK_MAX, Math.max(LOOK_MIN, settings.look * (direction > 0 ? LOOK_STEP : 1 / LOOK_STEP)));
  keep();
}

export function toggleInvert() {
  settings.invertY = !settings.invertY;
  keep();
}
