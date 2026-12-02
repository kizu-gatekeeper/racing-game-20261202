// Canyon Rush Grand Prix — boot and the one game loop.
// Input is read every frame, the world advances in fixed 1/60 s steps,
// and the renderer paints what is there. Screens: title, play (with the
// countdown inside the world), paused and the finish results.
//
// ?seed=N fixes the scenery. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUMP, EVENT_COUNT, EVENT_FINISH, EVENT_LAP } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the session best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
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
  let lastCountBeat = 4;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    world.reset();
    lastCountBeat = 4;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Countdown. Three laps of the Canyon Rush circuit.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function step() {
    const drive = screen === SCREEN_PLAY
      ? input.drive()
      : { steer: 0, throttle: false, brake: false, drift: false };
    const events = world.step(STEP, drive);
    if (events & EVENT_COUNT) {
      const beat = Math.ceil(3.2 - world.state.countT);
      if (beat !== lastCountBeat) {
        lastCountBeat = beat;
        audio.count(beat <= 0);
        if (beat <= 0) announce('Go!');
      }
    }
    if (events & EVENT_LAP) {
      audio.lap();
      announce(`Lap ${Math.min(world.state.player.lap, 3)} of 3.`);
    }
    if (events & EVENT_BUMP) audio.bump();
    if (events & EVENT_FINISH) {
      const p = world.state.player;
      if (p.bestLap && (best === 0 || p.bestLap < best)) {
        best = p.bestLap;
        saveBest(best);
      }
      audio.finish(world.state.position === 1);
      screen = SCREEN_OVER;
      announce(`Finished. Position ${world.state.position} of 4.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const p = world.state.player;
    audio.engine(Math.abs(p.speed) / 335, screen === SCREEN_PLAY && world.state.phase === 'racing');
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Canyon Rush Grand Prix. Press Enter or click to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
