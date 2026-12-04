// One clock format for the whole game: the discovery log (world.js) and the
// HUD timer (hud.js) print the same mm:ss, from this one function.

/** Seconds since launch as mm:ss. */
export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
