// The HUD and the panels over the world: the top bar (fuel, hull, cargo,
// score, survey count, clock), the discovery log, the star-chart minimap,
// the control hint, and the full-screen title / pause / end panels.

import { ANOMALY_TARGET, FIELD, PALETTE, RESOURCES, SHIP, WORLD } from './config.js';
import { formatClock } from './format.js';

const MINIMAP = { x: FIELD.width - 244, y: FIELD.height - 176, width: 220, height: 150 };
const LOG_PANEL = { x: FIELD.width - 308, y: 84, width: 288, height: 396 };

/** Split a log line to fit the panel, at most two lines. */
function wrapLine(text, maxChars) {
  if (text.length <= maxChars) return [text];
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    if (lines[lines.length - 1].length + word.length + 1 > maxChars && lines.length < 2) lines.push(word);
    else if (lines[lines.length - 1].length + word.length + 1 > maxChars) lines[lines.length - 1] += '…';
    else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + word;
  }
  return lines;
}

export function drawHud(painter, state, muted) {
  const { context, text, bar } = painter;
  const ship = state.ship;
  context.fillStyle = PALETTE.panel;
  context.fillRect(0, 0, FIELD.width, 64);
  context.fillStyle = PALETTE.panelEdge;
  context.fillRect(0, 64, FIELD.width, 1);
  bar(24, 34, 160, 13, ship.fuel / SHIP.fuelMax, PALETTE.fuel, 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(220, 34, 160, 13, ship.hull / SHIP.hullMax, PALETTE.hull, 'HULL', `${Math.ceil(ship.hull)}`);
  const resourceText = Object.keys(RESOURCES)
    .map((key) => `${RESOURCES[key].short} ${Math.floor(state.resources[key])}`)
    .join('   ');
  text('CARGO  ' + resourceText, 440, 46, 16, PALETTE.text, 'left', '600');
  text(`SCORE ${Math.floor(state.score)}`, 760, 46, 16, PALETTE.text, 'left', '600');
  text(`SURVEY ${state.surveyed}/7   ◆ ${state.anomalies}/${ANOMALY_TARGET}`, 930, 46, 16, PALETTE.gold, 'left', '600');
  text(`T+${formatClock(state.time)}`, 1150, 46, 16, PALETTE.text, 'left');
  if (muted) text('MUTED', 1215, 20, 12, PALETTE.muted, 'right');
  text('Find all 6 anomalies — dock at a waystation to refuel', FIELD.width / 2, 80, 13, PALETTE.muted, 'center');
  if (state.banner) {
    const width = context.measureText(state.banner).width + 36;
    context.fillStyle = 'rgba(5,7,15,0.75)';
    context.fillRect((FIELD.width - width) / 2, 92, width, 34);
    text(state.banner, FIELD.width / 2, 115, 17, PALETTE.banner, 'center', '600');
  }
}

export function drawLog(painter, state) {
  const { context, text } = painter;
  const panel = LOG_PANEL;
  context.fillStyle = PALETTE.panel;
  context.fillRect(panel.x, panel.y, panel.width, panel.height);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 1;
  context.strokeRect(panel.x + 0.5, panel.y + 0.5, panel.width, panel.height);
  text('DISCOVERY LOG', panel.x + 14, panel.y + 24, 14, PALETTE.logTitle, 'left', '600');
  const entries = state.log.slice(-8);
  let y = panel.y + 50;
  for (const entry of entries) {
    const lines = wrapLine(entry.text, 36);
    text(entry.time, panel.x + 14, y, 12, PALETTE.muted);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], panel.x + 62, y + index * 17, 12, PALETTE.text);
    }
    y += lines.length * 17 + 9;
    if (y > panel.y + panel.height - 24) break;
  }
  if (entries.length === 0) text('No discoveries yet.', panel.x + 14, y, 12, PALETTE.muted);
}

export function drawMinimap(painter, state) {
  const { context, text, camera } = painter;
  const map = MINIMAP;
  const scaleX = map.width / WORLD.width;
  const scaleY = map.height / WORLD.height;
  context.fillStyle = PALETTE.panel;
  context.fillRect(map.x, map.y, map.width, map.height);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 1;
  context.strokeRect(map.x + 0.5, map.y + 0.5, map.width, map.height);
  text('STAR CHART', map.x + 8, map.y - 8, 12, PALETTE.muted, 'left', '600');
  for (const planet of state.planets) {
    context.fillStyle = planet.scanned ? planet.color : '#5a6a8a';
    context.beginPath();
    context.arc(map.x + planet.x * scaleX, map.y + planet.y * scaleY, planet.anomalyFound ? 5 : 3.5, 0, Math.PI * 2);
    context.fill();
    if (planet.anomalyFound) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(map.x + planet.x * scaleX, map.y + planet.y * scaleY, 8, 0, Math.PI * 2);
      context.stroke();
    }
  }
  for (const station of state.stations) {
    context.fillStyle = '#7d94c4';
    context.fillRect(map.x + station.x * scaleX - 3, map.y + station.y * scaleY - 3, 6, 6);
  }
  const ship = state.ship;
  context.save();
  context.translate(map.x + ship.x * scaleX, map.y + ship.y * scaleY);
  context.rotate(ship.angle);
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.moveTo(7, 0);
  context.lineTo(-5, 4.5);
  context.lineTo(-5, -4.5);
  context.closePath();
  context.fill();
  context.restore();
  context.strokeStyle = 'rgba(255,255,255,0.45)';
  context.strokeRect(map.x + camera.x * scaleX, map.y + camera.y * scaleY, FIELD.width * scaleX, FIELD.height * scaleY);
}

export function drawHint(painter) {
  painter.text('WASD / arrows thrust & turn · mouse steers · click sets a course · Space scans · P pause · R restart · M mute', 24, FIELD.height - 14, 13, PALETTE.muted);
}

export function drawPanel(painter, title, lines, prompt, accent) {
  const { context, text } = painter;
  const width = 660;
  const height = 172 + lines.length * 32;
  const x = (FIELD.width - width) / 2;
  const y = (FIELD.height - height) / 2;
  context.fillStyle = 'rgba(5,8,18,0.72)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.fillStyle = PALETTE.panel;
  context.fillRect(x, y, width, height);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 1.5;
  context.strokeRect(x + 0.5, y + 0.5, width, height);
  text(title, FIELD.width / 2, y + 72, 46, accent ?? PALETTE.text, 'center', '700');
  for (let index = 0; index < lines.length; index += 1) {
    text(lines[index], FIELD.width / 2, y + 120 + index * 32, 18, index === 0 ? PALETTE.text : PALETTE.muted, 'center');
  }
  text(prompt, FIELD.width / 2, y + height - 30, 19, PALETTE.gold, 'center', '600');
}
