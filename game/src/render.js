// The frame: the world (world-view.js), then the HUD or a panel for the
// screen the game is on (hud.js), through one painter (painter.js). The
// 1280x720 playfield is scaled to fit the window and centred; the camera
// follows the ship through the survey map. No frame reads the clock or rolls
// dice: the same state always paints the same picture.

import { ANOMALY_TARGET, FIELD, PALETTE, WORLD } from './config.js';
import { formatClock } from './format.js';
import { clamp } from './geometry.js';
import { createPainter } from './painter.js';
import { drawWorld } from './world-view.js';
import { drawHint, drawHud, drawLog, drawMinimap, drawPanel } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const painter = createPainter(canvas);
  const context = painter.context;

  function resize() {
    painter.resize();
  }

  /** Paint one frame: the world, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    const ship = state.ship;
    painter.camera.x = clamp(ship.x - FIELD.width / 2, 0, WORLD.width - FIELD.width);
    painter.camera.y = clamp(ship.y - FIELD.height / 2, 0, WORLD.height - FIELD.height);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(painter.view.scale, 0, 0, painter.view.scale, painter.view.x, painter.view.y);
    drawWorld(painter, state);
    if (screen === SCREEN_TITLE) {
      drawPanel(painter, 'STELLAR DRIFT', [
        'Pilot the survey ship Kestrel through an uncharted drift.',
        'Scan seven worlds, chart six anomalies, bring the cargo home.',
        `Best survey ${Math.floor(best)} points`,
      ], 'Press Space or click to launch', '#8fd0ff');
      return;
    }
    drawHud(painter, state, muted);
    drawLog(painter, state);
    drawMinimap(painter, state);
    drawHint(painter);
    if (screen === SCREEN_PAUSED) {
      drawPanel(painter, 'Paused', ['The drift waits for no one — except now.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const resourceTotal = Math.floor(state.resources.he3 + state.resources.ti + state.resources.xeno);
      if (state.won) {
        drawPanel(painter, 'SURVEY COMPLETE', [
          `All ${ANOMALY_TARGET} anomalies charted in ${formatClock(state.time)}.`,
          `Score ${Math.floor(state.score)}  ·  Cargo ${resourceTotal} units  ·  Best ${Math.floor(best)}`,
        ], 'Press Space or click to fly again', PALETTE.gold);
      } else {
        const reason = state.reason === 'fuel'
          ? 'Out of fuel, adrift between the stars.'
          : 'Hull failure — the ship came apart in the belt.';
        drawPanel(painter, 'SHIP LOST', [
          reason,
          `Score ${Math.floor(state.score)}  ·  Surveyed ${state.surveyed}/7 worlds  ·  Best ${Math.floor(best)}`,
        ], 'Press Space or click to fly again', PALETTE.hull);
      }
    }
  }

  /** Screen pixels (client coordinates) to world coordinates, for clicks and the mouse. */
  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const fieldX = (clientX - rect.left) / (rect.width / FIELD.width);
    const fieldY = (clientY - rect.top) / (rect.height / FIELD.height);
    return { x: fieldX + painter.camera.x, y: fieldY + painter.camera.y };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, screenToWorld };
}
