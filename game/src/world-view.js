// Drawing the world itself: nebulas and the parallax starfield, planets
// with their rings and moons, waystations, asteroids, resource pods, the
// ship and its thrust flame, the scan ring and the particles. Drawing only:
// the world's state and the painter in, pixels out. No frame reads the clock
// or rolls dice: the same state always paints the same picture.

import { FIELD, PALETTE, RESOURCES } from './config.js';
import { clamp } from './geometry.js';

/** The deep-space backdrop: nebulas, then two starfields at two depths. */
function drawBackground(painter, state) {
  const { context, camera } = painter;
  context.fillStyle = PALETTE.deep;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.save();
  context.translate(-camera.x * 0.25, -camera.y * 0.25);
  for (const nebula of state.nebulas) {
    const gradient = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    gradient.addColorStop(0, nebula.color + '2e');
    gradient.addColorStop(1, nebula.color + '00');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
    context.fill();
  }
  for (const star of state.farStars) {
    context.globalAlpha = star.bright * 0.55;
    context.fillStyle = '#cdd8ee';
    context.fillRect(star.x, star.y, star.size, star.size);
  }
  context.restore();
  context.save();
  context.translate(-camera.x * 0.55, -camera.y * 0.55);
  for (const star of state.stars) {
    context.globalAlpha = star.bright;
    context.fillStyle = '#ffffff';
    context.fillRect(star.x, star.y, star.size, star.size);
  }
  context.restore();
  context.globalAlpha = 1;
}

function drawPlanet(painter, state, planet) {
  const { context, text } = painter;
  const gradient = context.createRadialGradient(
    planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
    planet.x, planet.y, planet.radius,
  );
  gradient.addColorStop(0, planet.color);
  gradient.addColorStop(1, planet.deep);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.18)';
  context.lineWidth = 1.5;
  context.stroke();
  if (planet.ring) {
    context.strokeStyle = 'rgba(220,230,255,0.4)';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(planet.x, planet.y, planet.radius * 1.7, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    context.stroke();
  }
  for (let moon = 0; moon < planet.moons; moon += 1) {
    const angle = state.time * 0.12 * (moon + 1) + moon * 2.1;
    const mx = planet.x + Math.cos(angle) * (planet.radius + 34 + moon * 14);
    const my = planet.y + Math.sin(angle) * (planet.radius + 34 + moon * 14);
    context.fillStyle = '#aab6cc';
    context.beginPath();
    context.arc(mx, my, 5, 0, Math.PI * 2);
    context.fill();
  }
  // The label: name, then what the survey knows about this world.
  text(planet.name, planet.x, planet.y - planet.radius - 30, 16, PALETTE.text, 'center', '600');
  if (planet.scanned) {
    const resource = RESOURCES[planet.resource];
    text(`✓ ${resource.short} ${Math.ceil(planet.amount)} left`, planet.x, planet.y - planet.radius - 10, 13, resource.color, 'center');
    if (planet.anomalyFound) text('◆ ANOMALY CHARTED', planet.x, planet.y + planet.radius + 24, 13, PALETTE.gold, 'center', '600');
  } else {
    text('? UNSURVEYED', planet.x, planet.y - planet.radius - 10, 13, PALETTE.muted, 'center');
  }
  // A sensor blip for an unsurveyed world the ship is close enough to sense.
  const ship = state.ship;
  const dx = planet.x - ship.x;
  const dy = planet.y - ship.y;
  if (!planet.scanned && dx * dx + dy * dy < 900 * 900) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4);
    context.strokeStyle = `rgba(143,208,255,${0.35 + pulse * 0.4})`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius + 12 + pulse * 6, 0, Math.PI * 2);
    context.stroke();
  }
}

function drawStation(painter, station, docked) {
  const { context, text } = painter;
  context.save();
  context.translate(station.x, station.y);
  context.rotate(0.4);
  context.fillStyle = '#1c2a4a';
  context.strokeStyle = docked ? PALETTE.fuel : '#7d94c4';
  context.lineWidth = 2;
  context.beginPath();
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const px = Math.cos(angle) * station.radius;
    const py = Math.sin(angle) * station.radius;
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#e8eef7';
  context.beginPath();
  context.arc(0, 0, 10, 0, Math.PI * 2);
  context.fill();
  context.restore();
  text(station.name, station.x, station.y - station.radius - 12, 13, '#b9c6de', 'center');
  if (docked) text('DOCKED — REFUELLING', station.x, station.y + station.radius + 22, 13, PALETTE.fuel, 'center', '600');
}

function drawAsteroid(painter, rock) {
  const { context } = painter;
  context.save();
  context.translate(rock.x, rock.y);
  context.rotate(rock.rotation);
  context.fillStyle = '#5d6474';
  context.strokeStyle = '#3a3f4c';
  context.lineWidth = 1.5;
  context.beginPath();
  for (let index = 0; index < rock.points.length; index += 1) {
    const angle = (index / rock.points.length) * Math.PI * 2;
    const px = Math.cos(angle) * rock.radius * rock.points[index];
    const py = Math.sin(angle) * rock.radius * rock.points[index];
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();
}

function drawPod(painter, pod, time) {
  const { context, text } = painter;
  const bob = Math.sin(time * 2 + pod.bob) * 4;
  const resource = RESOURCES[pod.resource];
  context.save();
  context.translate(pod.x, pod.y + bob);
  context.rotate(Math.PI / 4);
  context.fillStyle = resource.color;
  context.globalAlpha = 0.9;
  context.fillRect(-7, -7, 14, 14);
  context.globalAlpha = 1;
  context.strokeStyle = '#ffffff';
  context.lineWidth = 1.5;
  context.strokeRect(-7, -7, 14, 14);
  context.restore();
  text(resource.short, pod.x, pod.y + bob + 26, 11, resource.color, 'center');
}

function drawShip(painter, state) {
  const { context } = painter;
  const ship = state.ship;
  if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) return;
  context.save();
  context.translate(ship.x, ship.y);
  context.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 20 + 6 * Math.sin(state.time * 42);
    context.fillStyle = PALETTE.flame;
    context.beginPath();
    context.moveTo(-14, 6);
    context.lineTo(-14 - flicker, 0);
    context.lineTo(-14, -6);
    context.closePath();
    context.fill();
  }
  context.fillStyle = PALETTE.ship;
  context.beginPath();
  context.moveTo(22, 0);
  context.lineTo(-12, 11);
  context.lineTo(-7, 0);
  context.lineTo(-12, -11);
  context.closePath();
  context.fill();
  context.fillStyle = '#2c4a7a';
  context.beginPath();
  context.arc(6, 0, 4.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
  // Navigation target marker, when the ship is flying itself somewhere.
  if (state.navTarget) {
    context.strokeStyle = 'rgba(143,208,255,0.8)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(state.navTarget.x, state.navTarget.y, 12, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(state.navTarget.x - 18, state.navTarget.y);
    context.lineTo(state.navTarget.x + 18, state.navTarget.y);
    context.moveTo(state.navTarget.x, state.navTarget.y - 18);
    context.lineTo(state.navTarget.x, state.navTarget.y + 18);
    context.stroke();
  }
}

function drawScanRing(painter, scanRing) {
  const { context } = painter;
  const progress = scanRing.time / 1.4;
  const radius = scanRing.radius + progress * 260;
  context.strokeStyle = `rgba(127,212,255,${1 - progress})`;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(scanRing.x, scanRing.y, radius, 0, Math.PI * 2);
  context.stroke();
}

function drawParticles(painter, state) {
  const { context } = painter;
  for (const particle of state.particles) {
    context.globalAlpha = clamp(particle.life * 2, 0, 1);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

/** Paint the world: backdrop, bodies, particles, the scan ring and the ship. */
export function drawWorld(painter, state) {
  const { context, camera } = painter;
  drawBackground(painter, state);
  context.save();
  context.translate(-camera.x, -camera.y);
  for (const planet of state.planets) drawPlanet(painter, state, planet);
  for (const station of state.stations) drawStation(painter, station, state.ship.docked);
  for (const rock of state.asteroids) drawAsteroid(painter, rock);
  for (const pod of state.pods) {
    if (!pod.taken) drawPod(painter, pod, state.time);
  }
  drawParticles(painter, state);
  if (state.scanRing) drawScanRing(painter, state.scanRing);
  drawShip(painter, state);
  context.restore();
}
