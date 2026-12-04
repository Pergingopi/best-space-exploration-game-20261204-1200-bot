// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the survey map. ?shot=title|play|scan|log (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { BEST_KEY, SHIP, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { EVENT_HIT, EVENT_OVER, EVENT_SCAN } from './events.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilotControl, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, true);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  /** Space pressed this frame while playing: the survey beam, read once by step(). */
  let scanPressed = false;
  const titleHold = { until: 0, done: new Set() };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    announce('Playing. Survey seven worlds and chart six anomalies.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.setThrust(false);
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    announce(world.state.won
      ? `Survey complete. Score ${Math.floor(world.state.score)}. Best ${best}.`
      : `Ship lost. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) {
      scanPressed = true;
    }
  }

  function readControl() {
    const mouse = input.mouse();
    const click = input.takeClick();
    const control = {
      turn: input.turn(),
      thrust: input.thrust(),
      scan: scanPressed,
      mouse: null,
      click: null,
    };
    scanPressed = false;
    if (mouse.down) control.mouse = renderer.screenToWorld(mouse.x, mouse.y);
    if (click) {
      const target = renderer.screenToWorld(click.x, click.y);
      control.click = target;
      // A click on an unsurveyed world in range fires the survey beam at once.
      const ship = world.state.ship;
      for (const planet of world.state.planets) {
        if (planet.scanned) continue;
        const dx = planet.x - ship.x;
        const dy = planet.y - ship.y;
        const edge = Math.sqrt(dx * dx + dy * dy) - planet.radius;
        if (edge < SHIP.scanRange) {
          const clickDx = planet.x - target.x;
          const clickDy = planet.y - target.y;
          if (Math.sqrt(clickDx * clickDx + clickDy * clickDy) < planet.radius + 60) control.scan = true;
        }
      }
    }
    return control;
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen drifts through the live map behind its panel.
      world.step(STEP, autopilotControl(world.state, titleHold));
      return;
    }
    const anomaliesBefore = world.state.anomalies;
    const control = readControl();
    const events = world.step(STEP, control);
    audio.setThrust(world.state.ship.thrusting && screen === SCREEN_PLAY);
    if (events & EVENT_SCAN) {
      if (world.state.anomalies > anomaliesBefore) audio.discoveryFanfare();
      else audio.scanPing();
    }
    if (events & EVENT_HIT) {
      audio.hitThud();
      announce(world.state.ship.hull <= 20 ? 'Hull critical.' : 'Hull hit.');
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, audio.isMuted());
  }

  // Leaving the tab pauses a running game rather than letting the ship drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Paused.');
    }
  });

  announce('Stellar Drift. Press Space or click to launch the survey.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
