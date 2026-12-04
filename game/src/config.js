// STELLAR DRIFT — every tuning number, colour and name in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.
// The survey map itself is a much larger world the camera follows the ship through.

export const FIELD = { width: 1280, height: 720 };

/** The survey map, in world units: planets, stations and belts live inside it. */
export const WORLD = { width: 4200, height: 2800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many anomalies the survey must find before the mission is complete. */
export const ANOMALY_TARGET = 6;

export const SHIP = {
  radius: 15,
  thrust: 220,
  turnRate: 4.4,
  drag: 0.55,
  fuelMax: 100,
  /** Fuel burned per second of full thrust. */
  fuelBurn: 5.5,
  hullMax: 100,
  hullHit: 12,
  invulnerable: 1.5,
  /** Distance from a planet's edge inside which the survey beam works. */
  scanRange: 170,
  scanCost: 2,
  /** Resource units harvested per second while the beam is on a surveyed planet. */
  harvestRate: 9,
  /** Distance from a station's edge inside which the ship is docked and refuels. */
  dockRange: 80,
  refuelRate: 30,
};

/** The three resources a survey ship brings home, and what each is worth. */
export const RESOURCES = {
  he3: { name: 'Helium-3', short: 'He-3', color: '#7fd4ff', points: 2 },
  ti: { name: 'Titanium', short: 'Ti', color: '#c9d4e6', points: 2 },
  xeno: { name: 'Xenocrystal', short: 'Xeno', color: '#c58cff', points: 4 },
};

/** Planets of the drift, in the order the survey chart lists them. */
export const PLANET_NAMES = ['Aurelia', 'Brindle', 'Caelum', 'Drosk', 'Emberline', 'Farrow', 'Ghal'];

export const PLANET_COLORS = [
  ['#e8a34c', '#8a5a22'],
  ['#7fb069', '#3d6b35'],
  ['#6fb7d9', '#2e5f7a'],
  ['#c96f5a', '#6e2f24'],
  ['#d94f3d', '#7a1f14'],
  ['#9aa7bd', '#4a5568'],
  ['#b48ce8', '#5b3a8a'],
];

export const PLANET_RESOURCES = ['he3', 'ti', 'he3', 'ti', 'xeno', 'ti', 'xeno'];

/** Flavour each anomaly reports when the survey beam finds it. */
export const ANOMALY_NOTES = [
  'a hollow moon humming at 41 Hz',
  'a derelict beacon, still broadcasting',
  'crystal growths spelling no known script',
  'a crater that is warm on the night side',
  'a signal that answers back, one second late',
  'a ring of black glass, perfectly circular',
];

export const STATION_NAMES = ['Waystation Kestrel', 'Waystation Meridian', 'Waystation Lantern'];

/** Points for a first survey, and for the anomaly it may hide. */
export const SCORE = { scan: 50, anomaly: 150, pod: 25 };

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0f22',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelEdge: '#2c3a5e',
  text: '#e8eef7',
  muted: '#93a1bd',
  gold: '#f2c94c',
  fuel: '#58d68d',
  hull: '#e5534b',
  ship: '#dfe8f5',
  flame: '#ffb347',
  logTitle: '#8fd0ff',
  banner: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'stellar-drift.best';
