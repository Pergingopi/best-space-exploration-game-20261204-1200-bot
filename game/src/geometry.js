// The geometry every module shares: squared distances (no square root until
// one is needed), edge distances between the ship and a body, the wrapped
// angle between two headings, and clamping. The simulation (simulate.js,
// survey.js), the autopilot (shots.js) and the renderer all measure the same way.

export const TWO_PI = Math.PI * 2;

/** Squared distance between two points. */
export function distanceSquared(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** Where a body sits, and how the ship reaches it: edge distance, not centre distance. */
export function edgeDistance(ship, body) {
  return Math.sqrt(distanceSquared(ship.x, ship.y, body.x, body.y)) - body.radius;
}

/** The signed turn from one heading to another, wrapped to [-π, π]. */
export function angleDifference(from, to) {
  let difference = to - from;
  while (difference > Math.PI) difference -= TWO_PI;
  while (difference < -Math.PI) difference += TWO_PI;
  return difference;
}

/** A value held inside [min, max]. */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
