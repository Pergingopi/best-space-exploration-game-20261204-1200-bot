// The survey map and its rules: one seeded world (build.js), the fixed-step
// simulation that flies the ship through it (simulate.js for flight, hits,
// pods and docking; survey.js for the scan beam and harvesting), and the log
// and banner the loop reads. Nothing here reads the clock or the network:
// one seed, one map, one history.
//
// The event flags live in events.js and are re-exported here, so the loop
// and the screenshot scenes can keep importing them from this module.

import { ANOMALY_TARGET, SHIP, WORLD } from './config.js';
import { createRandom } from './random.js';
import { formatClock } from './format.js';
import {
  buildAsteroids,
  buildNebulas,
  buildPlanets,
  buildPods,
  buildStations,
  buildStars,
} from './build.js';
import { ageEffects, checkEnd, flyShip, stepAsteroids, stepDocking, stepPods } from './simulate.js';
import { stepSurvey } from './survey.js';

export { EVENT_COLLECT, EVENT_HIT, EVENT_OVER, EVENT_REFUEL, EVENT_SCAN, EVENT_WIN } from './events.js';

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    time: 0,
    score: 0,
    ship: null,
    planets: [],
    stations: [],
    asteroids: [],
    pods: [],
    stars: [],
    farStars: [],
    nebulas: [],
    resources: { he3: 0, ti: 0, xeno: 0 },
    surveyed: 0,
    anomalies: 0,
    log: [],
    banner: '',
    bannerTime: 0,
    scanRing: null,
    particles: [],
    navTarget: null,
    over: false,
    won: false,
    reason: '',
    stats: { scans: 0, collected: 0, hits: 0, dockings: 0 },
    wasDocked: false,
  };

  function pushLog(text) {
    state.log.push({ time: formatClock(state.time), text });
    if (state.log.length > 40) state.log.shift();
  }

  function setBanner(text) {
    state.banner = text;
    state.bannerTime = 3.2;
  }

  /** The log and banner, handed to the step phases as one object. */
  const fx = { pushLog, setBanner };

  function reset() {
    const fresh = createRandom(seed);
    state.time = 0;
    state.score = 0;
    state.planets = buildPlanets(fresh);
    state.stations = buildStations(fresh);
    state.asteroids = buildAsteroids(fresh, state.planets);
    state.pods = buildPods(fresh);
    state.stars = buildStars(fresh, 320, WORLD);
    state.farStars = buildStars(fresh, 180, WORLD);
    state.nebulas = buildNebulas(fresh);
    state.resources = { he3: 0, ti: 0, xeno: 0 };
    state.surveyed = 0;
    state.anomalies = 0;
    state.log = [];
    state.banner = '';
    state.bannerTime = 0;
    state.scanRing = null;
    state.particles = [];
    state.navTarget = null;
    state.over = false;
    state.won = false;
    state.reason = '';
    state.stats = { scans: 0, collected: 0, hits: 0, dockings: 0 };
    state.wasDocked = false;
    const home = state.stations[0];
    state.ship = {
      x: home.x - 180,
      y: home.y + 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 4,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
      invulnerable: 0,
      thrusting: false,
      docked: false,
    };
    pushLog('Survey launched from Waystation Kestrel.');
    pushLog(`Chart: ${state.planets.length} worlds, ${ANOMALY_TARGET} anomalies to find.`);
  }

  /** One fixed step: fly, collide, collect, survey, dock, age, then end if the survey is over. */
  function step(dt, control) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    flyShip(state, dt, control);
    events |= stepAsteroids(state, dt, fx);
    events |= stepPods(state, dt, fx);
    events |= stepSurvey(state, dt, control, fx);
    events |= stepDocking(state, dt, fx);
    ageEffects(state, dt);
    return events | checkEnd(state, fx);
  }

  reset();
  return { state, reset, step, pushLog, formatClock };
}
