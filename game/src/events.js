// The simulation's event flags: one bit per thing a step can report, so the
// loop (main.js) and the screenshot scenes (shots.js) can react without
// re-reading the world. world.js re-exports them for its old import sites.

export const EVENT_SCAN = 1;
export const EVENT_COLLECT = 2;
export const EVENT_HIT = 4;
export const EVENT_REFUEL = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
