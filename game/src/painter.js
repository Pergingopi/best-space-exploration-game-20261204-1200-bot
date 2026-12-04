// The canvas and its two helpers: the 2d context, the 1280x720 playfield
// scaled to fit the window and centred (view), the camera that follows the
// ship, cached fonts for text, and bars for the HUD. The world painter
// (world-view.js) and the HUD (hud.js) both draw through this one object.

import { FIELD, FONT, PALETTE } from './config.js';
import { clamp } from './geometry.js';

export function createPainter(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const camera = { x: 0, y: 0 };
  const fonts = new Map();

  /** Fit the canvas to the window; the playfield scales to fit and centres. */
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    const key = `${weight}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`.trim());
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function bar(x, y, width, height, fraction, color, label, valueText) {
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.fillRect(x, y, width, height);
    context.fillStyle = color;
    context.fillRect(x, y, width * clamp(fraction, 0, 1), height);
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width, height);
    text(label, x, y - 6, 12, PALETTE.muted);
    text(valueText, x + width + 8, y + height - 2, 13, PALETTE.text);
  }

  return { context, view, camera, resize, text, bar };
}
