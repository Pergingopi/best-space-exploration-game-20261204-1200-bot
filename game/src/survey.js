// The survey beam: scanning an unsurveyed world in range, and harvesting a
// surveyed world's cache while the ship holds station. `fx` is world.js's
// { pushLog, setBanner } — the only way this module talks back to the log.

import { ANOMALY_TARGET, RESOURCES, SCORE, SHIP } from './config.js';
import { EVENT_SCAN } from './events.js';
import { edgeDistance } from './geometry.js';

/** The nearest unsurveyed world inside the survey beam's reach, if any. */
export function scanNearestPlanet(state) {
  const ship = state.ship;
  let best = null;
  let bestDistance = Infinity;
  for (const planet of state.planets) {
    if (planet.scanned) continue;
    const edge = edgeDistance(ship, planet);
    if (edge < SHIP.scanRange && edge < bestDistance) {
      best = planet;
      bestDistance = edge;
    }
  }
  return best;
}

/** Fire the beam at one world: pay the fuel, chart it, and maybe find an anomaly. */
export function doScan(state, planet, fx) {
  const ship = state.ship;
  ship.fuel = Math.max(0, ship.fuel - SHIP.scanCost);
  planet.scanned = true;
  state.surveyed += 1;
  state.stats.scans += 1;
  state.score += SCORE.scan;
  state.scanRing = { x: planet.x, y: planet.y, radius: planet.radius, time: 0 };
  const resource = RESOURCES[planet.resource];
  fx.pushLog(`Scanned ${planet.name}: ${resource.name} cache, ${planet.amount} units.`);
  let events = EVENT_SCAN;
  if (planet.anomaly && !planet.anomalyFound) {
    planet.anomalyFound = true;
    state.anomalies += 1;
    state.score += SCORE.anomaly;
    fx.pushLog(`ANOMALY on ${planet.name}: ${planet.anomalyNote}.`);
    fx.setBanner(`ANOMALY DETECTED — ${planet.name}`);
  } else {
    fx.setBanner(`${planet.name} surveyed — ${resource.name} found`);
  }
  return events;
}

/**
 * One step's survey work: Space scans the nearest unsurveyed world in range;
 * a surveyed world keeps yielding its cache while the ship holds station.
 */
export function stepSurvey(state, dt, control, fx) {
  let events = 0;
  if (control.scan) {
    const planet = scanNearestPlanet(state);
    if (planet) events |= doScan(state, planet, fx);
  }
  for (const planet of state.planets) {
    if (!planet.scanned || planet.amount <= 0) continue;
    if (edgeDistance(state.ship, planet) >= SHIP.scanRange) continue;
    const take = Math.min(planet.amount, SHIP.harvestRate * dt);
    planet.amount -= take;
    state.resources[planet.resource] += take;
    state.stats.collected += take;
    state.score += take * RESOURCES[planet.resource].points;
    if (planet.amount <= 0) {
      fx.pushLog(`${planet.name} cache depleted.`);
      fx.setBanner(`${planet.name} depleted — find the next world`);
    }
    if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
      state.particles.push({
        x: planet.x + Math.cos(state.ship.angle) * planet.radius * 0.6,
        y: planet.y + Math.sin(state.ship.angle) * planet.radius * 0.6,
        vx: 0,
        vy: -20,
        life: 0.6,
        size: 2.5,
        color: RESOURCES[planet.resource].color,
      });
    }
  }
  return events;
}
