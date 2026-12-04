// One fixed step's phases, in the order world.js runs them: fly the ship,
// drift the asteroids and take their hits, pick up resource pods, dock and
// refuel, age the particles and banners, then check whether the survey ends.
// `fx` is world.js's { pushLog, setBanner }. Each phase returns the event
// bits it raised; docking also leaves the answer on state.ship.docked, which
// the end check reads.

import { ANOMALY_TARGET, RESOURCES, SCORE, SHIP, WORLD } from './config.js';
import { EVENT_COLLECT, EVENT_HIT, EVENT_OVER, EVENT_REFUEL, EVENT_WIN } from './events.js';
import { angleDifference, distanceSquared, edgeDistance, TWO_PI } from './geometry.js';

/** Steering, thrust, drag and the map's edge: where the ship ends the step. */
export function flyShip(state, dt, control) {
  const ship = state.ship;
  if (control.click) {
    state.navTarget = { x: control.click.x, y: control.click.y };
  }

  // Steering: keys turn by hand; otherwise the ship turns toward the mouse
  // while it is held, or toward its navigation target.
  let desiredAngle = null;
  if (control.turn !== 0) {
    ship.angle += control.turn * SHIP.turnRate * dt;
  } else if (control.mouse && control.mouse.down) {
    desiredAngle = Math.atan2(control.mouse.y - ship.y, control.mouse.x - ship.x);
  } else if (state.navTarget) {
    const distance = Math.sqrt(distanceSquared(ship.x, ship.y, state.navTarget.x, state.navTarget.y));
    if (distance < 60) state.navTarget = null;
    else desiredAngle = Math.atan2(state.navTarget.y - ship.y, state.navTarget.x - ship.x);
  }
  if (desiredAngle !== null) {
    const difference = angleDifference(ship.angle, desiredAngle);
    const turn = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, difference));
    ship.angle += turn;
  }

  // Thrust: keys, a held mouse, or a navigation target the nose already points at.
  let thrust = 0;
  if (control.thrust === 1) thrust = 1;
  else if (control.thrust === -1) thrust = -0.5;
  else if (control.mouse && control.mouse.down) thrust = 1;
  else if (state.navTarget && desiredAngle !== null) {
    const difference = Math.abs(desiredAngle - ship.angle);
    if (difference < 0.6 || difference > TWO_PI - 0.6) thrust = 1;
  }

  ship.thrusting = false;
  if (thrust !== 0 && ship.fuel > 0) {
    const power = thrust > 0 ? 1 : -0.6;
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * power * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * power * dt;
    if (thrust > 0) {
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
      for (let index = 0; index < 2; index += 1) {
        state.particles.push({
          x: ship.x - Math.cos(ship.angle) * 18,
          y: ship.y - Math.sin(ship.angle) * 18,
          vx: -Math.cos(ship.angle) * 90 + (index === 0 ? 14 : -14),
          vy: -Math.sin(ship.angle) * 90 + (index === 0 ? -10 : 10),
          life: 0.45,
          size: 3,
          color: '#ffb347',
        });
      }
    }
  }

  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}

/** Asteroids drift; the belted ones keep their slow orbit. A hit costs hull. */
export function stepAsteroids(state, dt, fx) {
  const ship = state.ship;
  let events = 0;
  for (const rock of state.asteroids) {
    if (rock.centre) {
      rock.orbitAngle += rock.orbitSpeed * dt;
      rock.x = rock.centre.x + Math.cos(rock.orbitAngle) * rock.orbitRadius;
      rock.y = rock.centre.y + Math.sin(rock.orbitAngle) * rock.orbitRadius;
    } else {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (rock.x < 60) rock.x = WORLD.width - 60;
      if (rock.x > WORLD.width - 60) rock.x = 60;
      if (rock.y < 60) rock.y = WORLD.height - 60;
      if (rock.y > WORLD.height - 60) rock.y = 60;
    }
    rock.rotation += rock.spin * dt;
    if (ship.invulnerable <= 0 && distanceSquared(ship.x, ship.y, rock.x, rock.y) < (rock.radius + SHIP.radius) * (rock.radius + SHIP.radius)) {
      ship.hull -= SHIP.hullHit;
      ship.invulnerable = SHIP.invulnerable;
      state.stats.hits += 1;
      events |= EVENT_HIT;
      fx.setBanner('HULL HIT — asteroid strike');
      fx.pushLog('Hull strike: asteroid impact, plating holding.');
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 120;
      ship.vy += Math.sin(push) * 120;
    }
  }
  return events;
}

/** Resource pods drift by, waiting to be picked up. */
export function stepPods(state, dt, fx) {
  const ship = state.ship;
  let events = 0;
  for (const pod of state.pods) {
    pod.bob += dt;
    if (!pod.taken && distanceSquared(ship.x, ship.y, pod.x, pod.y) < 30 * 30) {
      pod.taken = true;
      state.resources[pod.resource] += 10;
      state.stats.collected += 10;
      state.score += SCORE.pod;
      events |= EVENT_COLLECT;
      fx.pushLog(`Recovered ${RESOURCES[pod.resource].name} pod (+10).`);
    }
  }
  return events;
}

/** Waystations refuel a docked ship, and a docking is logged once. */
export function stepDocking(state, dt, fx) {
  const ship = state.ship;
  let docked = false;
  let events = 0;
  for (const station of state.stations) {
    if (edgeDistance(ship, station) < SHIP.dockRange) {
      docked = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
      if (!state.wasDocked) {
        state.stats.dockings += 1;
        events |= EVENT_REFUEL;
        fx.pushLog(`Docked at ${station.name} — refuelling.`);
      }
    }
  }
  ship.docked = docked;
  state.wasDocked = docked;
  return events;
}

/** Particles and the scan ring age out; the banner fades. */
export function ageEffects(state, dt) {
  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (particle.life <= 0) state.particles.splice(index, 1);
  }
  if (state.scanRing) {
    state.scanRing.time += dt;
    if (state.scanRing.time > 1.4) state.scanRing = null;
  }
  if (state.bannerTime > 0) {
    state.bannerTime -= dt;
    if (state.bannerTime <= 0) state.banner = '';
  }
}

/** Whether the survey ends this step: hull gone, fuel gone, or all anomalies charted. */
export function checkEnd(state, fx) {
  const ship = state.ship;
  if (ship.hull <= 0) {
    ship.hull = 0;
    state.over = true;
    state.won = false;
    state.reason = 'hull';
    fx.pushLog('Hull failure. The survey ends here.');
    return EVENT_OVER;
  }
  if (ship.fuel <= 0 && !ship.docked) {
    ship.fuel = 0;
    state.over = true;
    state.won = false;
    state.reason = 'fuel';
    fx.pushLog('Fuel exhausted. The Drift keeps the ship.');
    return EVENT_OVER;
  }
  if (state.anomalies >= ANOMALY_TARGET) {
    state.over = true;
    state.won = true;
    state.reason = 'survey';
    fx.pushLog(`Survey complete: all ${ANOMALY_TARGET} anomalies charted.`);
    return EVENT_OVER | EVENT_WIN;
  }
  return 0;
}
