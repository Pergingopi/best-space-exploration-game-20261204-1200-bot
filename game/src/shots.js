// The screenshot scenes behind ?shot=title|play|scan|log. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (fly to the nearest unsurveyed world, scan it in range, hold still to
// harvest its cache, detour to a waystation when fuel runs low), so the frame is what
// a short game really looks like and the same seed always gives the same frame.

import { EVENT_SCAN, EVENT_WIN } from './events.js';
import { SHIP } from './config.js';
import { angleDifference, edgeDistance } from './geometry.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const LOG_SECONDS = 170;
const SCAN_LIMIT_SECONDS = 150;
const RING_SETTLE_SECONDS = 0.45;
const HARVEST_HOLD_SECONDS = 9;

/** The autopilot's next control: where to fly, whether to thrust, whether to scan. */
export function autopilotControl(state, hold) {
  const ship = state.ship;
  const control = { turn: 0, thrust: 0, scan: false, mouse: null, click: null };

  // Low fuel: the nearest waystation comes first, and a docked ship waits.
  if (ship.fuel < 40 || (ship.docked && ship.fuel < 95)) {
    let station = null;
    let best = Infinity;
    for (const candidate of state.stations) {
      const edge = edgeDistance(ship, candidate);
      if (edge < best) {
        best = edge;
        station = candidate;
      }
    }
    if (ship.docked) return control;
    return steerToward(state, station.x, station.y, control);
  }

  // Finish harvesting the world under the beam before moving on: a surveyed
  // cache keeps paying while the ship holds station, so the pilot stays until
  // the hold runs out, then never lingers at that world again.
  for (const planet of state.planets) {
    if (!planet.scanned || planet.amount <= 0 || hold.done.has(planet.id)) continue;
    if (edgeDistance(ship, planet) >= SHIP.scanRange) continue;
    if (hold.until === 0) hold.until = state.time + HARVEST_HOLD_SECONDS;
    if (state.time < hold.until) return control;
    hold.done.add(planet.id);
    hold.until = 0;
  }

  // The nearest world that still has something to give: unsurveyed first,
  // then a surveyed one whose cache is not yet empty.
  let target = null;
  let best = Infinity;
  for (const planet of state.planets) {
    if (planet.scanned && planet.amount <= 0) continue;
    const edge = edgeDistance(ship, planet);
    const priority = planet.scanned ? edge + 400 : edge;
    if (priority < best) {
      best = priority;
      target = planet;
    }
  }
  if (!target) return control;

  const edge = edgeDistance(ship, target);
  if (!target.scanned && edge < SHIP.scanRange) control.scan = true;
  return steerToward(state, target.x, target.y, control);
}

function steerToward(state, x, y, control) {
  const ship = state.ship;
  const difference = angleDifference(ship.angle, Math.atan2(y - ship.y, x - ship.x));
  control.turn = difference > 0.06 ? 1 : difference < -0.06 ? -1 : 0;
  control.thrust = Math.abs(difference) < 0.5 ? 1 : 0;
  return control;
}

/**
 * Set `world` to the named scene (title, play, scan or log; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  const hold = { until: 0, done: new Set() };
  if (name !== 'play' && name !== 'scan' && name !== 'log') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilotControl(state, hold));
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'scan') {
    for (let index = 0; index < SCAN_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilotControl(state, hold));
      if (events & EVENT_SCAN) {
        // Let the scan ring bloom before the frame is taken.
        for (let extra = 0; extra < RING_SETTLE_SECONDS / STEP; extra += 1) {
          world.step(STEP, { turn: 0, thrust: 0, scan: false, mouse: null, click: null });
        }
        break;
      }
      if (events & EVENT_WIN) break;
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  const limit = name === 'log' ? LOG_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilotControl(state, hold));
    if (events & EVENT_WIN) break;
    if (state.over) break;
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}
