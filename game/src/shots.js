// Screenshot scenes behind ?shot=start|play|end (with &seed=N).
// start: the grid on the start line under the title card.
// play: the race 16 seconds in, the autopilot driving the player's car.
// end: the autopilot runs the whole grand prix to the finish screen —
// the same rules, the same world, just driven by the racing line.

import { STEP, TOTAL_LAPS } from './config.js';
import { autopilotDrive } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function runSeconds(world, seconds) {
  // Burn through the countdown first so the clock is a race clock.
  while (world.state.phase === 'countdown') world.step(STEP, { steer: 0, throttle: false, brake: false, drift: false });
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, autopilotDrive(world.state));
    if (world.state.phase === 'finished') break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runSeconds(world, 16);
    return { screen: SCREEN_PLAY, best: world.state.player.bestLap };
  }
  if (name === 'end') {
    runSeconds(world, 300);
    return { screen: SCREEN_OVER, best: world.state.player.bestLap };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

export { TOTAL_LAPS };
