// One seeded build of the survey map: planets, waystations, asteroid belts
// and resource pods, plus the starfield and nebulas behind them. The builders
// take the seeded generator and consume it in a fixed order, so one seed
// always deals one map — world.js calls them in the order listed here.
// Nothing here reads the clock or the network.

import {
  ANOMALY_NOTES,
  ANOMALY_TARGET,
  PLANET_COLORS,
  PLANET_NAMES,
  PLANET_RESOURCES,
  STATION_NAMES,
  WORLD,
} from './config.js';
import { randomInt, randomPick, randomRange } from './random.js';
import { distanceSquared, TWO_PI } from './geometry.js';

export function buildPlanets(random) {
  const planets = [];
  const centreX = WORLD.width / 2;
  const centreY = WORLD.height / 2;
  for (let index = 0; index < PLANET_NAMES.length; index += 1) {
    let x = centreX;
    let y = centreY;
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt += 1) {
      const angle = (index / PLANET_NAMES.length) * TWO_PI + randomRange(random, -0.35, 0.35);
      const radius = randomRange(random, 620, 1180);
      x = centreX + Math.cos(angle) * radius;
      y = centreY + Math.sin(angle) * radius * 0.72;
      x = Math.max(320, Math.min(WORLD.width - 320, x));
      y = Math.max(300, Math.min(WORLD.height - 300, y));
      placed = planets.every((other) => distanceSquared(x, y, other.x, other.y) > 520 * 520);
    }
    const resource = PLANET_RESOURCES[index];
    const hasAnomaly = index < ANOMALY_TARGET;
    planets.push({
      id: index,
      name: PLANET_NAMES[index],
      x,
      y,
      radius: randomRange(random, 64, 110),
      color: PLANET_COLORS[index][0],
      deep: PLANET_COLORS[index][1],
      resource,
      amount: randomInt(random, 60, 120),
      scanned: false,
      anomaly: hasAnomaly,
      anomalyFound: false,
      anomalyNote: ANOMALY_NOTES[index % ANOMALY_NOTES.length],
      ring: random() < 0.35,
      moons: randomInt(random, 0, 2),
    });
  }
  return planets;
}

export function buildStations(random) {
  return STATION_NAMES.map((name, index) => {
    const angle = (index / STATION_NAMES.length) * TWO_PI + 0.5;
    return {
      id: index,
      name,
      x: WORLD.width / 2 + Math.cos(angle) * randomRange(random, 380, 520),
      y: WORLD.height / 2 + Math.sin(angle) * randomRange(random, 260, 380),
      radius: 46,
    };
  });
}

export function buildAsteroids(random, planets) {
  const asteroids = [];
  const belts = [planets[2], planets[5]];
  for (const centre of belts) {
    const count = centre === planets[2] ? 18 : 14;
    for (let index = 0; index < count; index += 1) {
      const angle = random() * TWO_PI;
      const orbit = randomRange(random, centre.radius + 150, centre.radius + 330);
      const speed = randomRange(random, 0.05, 0.16) * (random() < 0.5 ? 1 : -1);
      asteroids.push(makeAsteroid(random, centre.x + Math.cos(angle) * orbit, centre.y + Math.sin(angle) * orbit, speed, angle, orbit, centre));
    }
  }
  for (let index = 0; index < 14; index += 1) {
    asteroids.push(makeAsteroid(random, randomRange(random, 200, WORLD.width - 200), randomRange(random, 200, WORLD.height - 200), 0, 0, 0, null));
  }
  return asteroids;
}

function makeAsteroid(random, x, y, orbitSpeed, orbitAngle, orbitRadius, centre) {
  const points = [];
  const count = randomInt(random, 6, 8);
  for (let index = 0; index < count; index += 1) {
    points.push(randomRange(random, 0.7, 1.15));
  }
  return {
    x,
    y,
    vx: randomRange(random, -14, 14),
    vy: randomRange(random, -14, 14),
    radius: randomRange(random, 9, 24),
    rotation: random() * TWO_PI,
    spin: randomRange(random, -0.4, 0.4),
    points,
    orbitSpeed,
    orbitAngle,
    orbitRadius,
    centre,
  };
}

export function buildPods(random) {
  const pods = [];
  for (let index = 0; index < 10; index += 1) {
    pods.push({
      id: index,
      x: randomRange(random, 260, WORLD.width - 260),
      y: randomRange(random, 240, WORLD.height - 240),
      resource: randomPick(random, ['he3', 'ti', 'xeno']),
      taken: false,
      bob: random() * TWO_PI,
    });
  }
  return pods;
}

export function buildStars(random, count, spread) {
  const stars = [];
  for (let index = 0; index < count; index += 1) {
    stars.push({
      x: random() * spread.width,
      y: random() * spread.height,
      size: randomRange(random, 0.6, 2.1),
      bright: randomRange(random, 0.35, 1),
    });
  }
  return stars;
}

export function buildNebulas(random) {
  const colors = ['#274b8f', '#5b2a6e', '#1f5e52', '#7a3b2e', '#2c4a7a', '#4a2a5e'];
  const nebulas = [];
  for (let index = 0; index < 6; index += 1) {
    nebulas.push({
      x: randomRange(random, 300, WORLD.width - 300),
      y: randomRange(random, 300, WORLD.height - 300),
      radius: randomRange(random, 320, 640),
      color: colors[index % colors.length],
    });
  }
  return nebulas;
}
