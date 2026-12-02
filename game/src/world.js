// Race simulation: the player's car physics, three rival cars that follow
// the racing line, lap and position accounting, the countdown and the
// finish. Pure stepping code — rendering and input live elsewhere, and
// the screenshot stager drives this same world with an autopilot.

import { CAR, COUNTDOWN, PLAYER, RIVALS, TOTAL_LAPS } from './config.js';
import { buildTrack, nearestIndex, pointAt } from './track.js';

export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_COUNT = 4;
export const EVENT_BUMP = 8;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function makeCar(def, slot, track) {
  // Grid slots sit just behind the start line, two by two.
  const back = 26 + Math.floor(slot / 2) * 30;
  const side = slot % 2 === 0 ? -17 : 17;
  const spot = pointAt(track, 0, -back, side);
  return {
    name: def.name,
    color: def.color,
    x: spot.x,
    y: spot.y,
    angle: spot.heading,
    speed: 0,
    progressIndex: track.count - back,
    totalProgress: -back,
    // Lap 0 means "on the grid, has not crossed the start line yet"; the
    // first crossing begins lap 1 and is not a completed lap.
    lap: 0,
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    finished: false,
    finishTime: 0,
    offTrack: false,
    skill: def.skill ?? 1,
    aggression: def.aggression ?? 0,
    wobble: slot * 1.7,
  };
}

export function createWorld(random) {
  const track = buildTrack();
  const state = {
    track,
    phase: 'countdown', // countdown | racing | finished
    countT: 0,
    lastCount: 4,
    time: 0,
    player: null,
    rivals: [],
    cars: [],
    position: 4,
    scenerySeed: random ? Math.floor(random.next() * 1e9) : 1,
  };

  function reset() {
    state.player = makeCar(PLAYER, 0, track);
    state.rivals = RIVALS.map((def, i) => makeCar(def, i + 1, track));
    state.cars = [state.player, ...state.rivals];
    state.phase = 'countdown';
    state.countT = 0;
    state.lastCount = 4;
    state.time = 0;
    state.position = 4;
  }

  function updateProgress(car, dt) {
    const near = nearestIndex(track, car.x, car.y, car.progressIndex);
    let delta = near.index - car.progressIndex;
    if (delta > track.count / 2) delta -= track.count;
    if (delta < -track.count / 2) delta += track.count;
    car.progressIndex = near.index;
    car.totalProgress += delta;
    car.offTrack = near.distance > track.halfWidth + 4;
    // A lap is a full loop of progress past the start line.
    const lapNow = Math.floor(car.totalProgress / track.count) + 1;
    if (lapNow !== car.lap) {
      if (car.lap >= 1) {
        const lapTime = state.time - car.lapStart;
        car.lastLap = lapTime;
        if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      }
      car.lapStart = state.time;
      car.lap = lapNow;
      return true;
    }
    return false;
  }

  function stepPlayer(dt, drive) {
    const car = state.player;
    if (state.phase !== 'racing' || car.finished) {
      car.speed *= Math.max(0, 1 - 3 * dt);
      return 0;
    }
    const top = car.offTrack ? CAR.dirtTopSpeed : CAR.topSpeed;
    if (drive.throttle) car.speed += CAR.accel * dt;
    else if (drive.brake && car.speed > 12) car.speed -= CAR.brake * dt;
    else if (drive.brake) car.speed -= CAR.accel * 0.55 * dt; // reverse
    car.speed -= car.speed * CAR.drag * dt;
    if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
    if (car.speed < -CAR.reverseSpeed) car.speed = -CAR.reverseSpeed;
    const grip = car.offTrack ? CAR.dirtGrip : drive.drift ? CAR.driftGrip : 1;
    const speedFactor = Math.min(1, Math.abs(car.speed) / 90) * (1 - CAR.steerFade * Math.min(1, Math.abs(car.speed) / CAR.topSpeed));
    car.angle += drive.steer * CAR.steer * speedFactor * grip * dt * (car.speed < 0 ? -1 : 1);
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    car.x = Math.min(1252, Math.max(28, car.x));
    car.y = Math.min(692, Math.max(28, car.y));
    let events = 0;
    if (updateProgress(car, dt)) {
      if (car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = state.time;
        state.phase = 'finished';
        events |= EVENT_FINISH;
      } else {
        events |= EVENT_LAP;
      }
    }
    return events;
  }

  function stepRival(car, dt) {
    if (state.phase !== 'racing') return;
    if (car.finished) {
      car.speed *= Math.max(0, 1 - 1.5 * dt);
      car.x += Math.cos(car.angle) * car.speed * dt;
      car.y += Math.sin(car.angle) * car.speed * dt;
      return;
    }
    const sample = track.samples[car.progressIndex];
    const bend = Math.abs(sample.bend);
    const cornerSpeed = CAR.topSpeed * Math.max(0.42, 1 - bend * 1.15);
    let target = Math.min(CAR.topSpeed * car.skill, cornerSpeed * (0.9 + car.skill * 0.16));
    // Traffic sense: a car close ahead caps the target, so the field does
    // not simply ram its way through the first corners.
    for (const other of state.cars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const forward = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
      const lateral = Math.abs(-dx * Math.sin(car.angle) + dy * Math.cos(car.angle));
      if (forward > 0 && forward < 52 && lateral < 17) target = Math.min(target, other.speed + 12);
    }
    if (car.speed < target) car.speed = Math.min(target, car.speed + CAR.accel * 0.82 * dt);
    else car.speed = Math.max(target, car.speed - CAR.brake * 0.8 * dt);
    const look = 14 + car.speed * 0.16;
    const sway = Math.sin(state.time * 0.35 + car.wobble) * 7;
    const aim = pointAt(track, car.progressIndex, look, car.aggression * 0.5 + sway);
    const want = Math.atan2(aim.y - car.y, aim.x - car.x);
    car.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, wrapAngle(want - car.angle)));
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    if (updateProgress(car, dt) && car.lap > TOTAL_LAPS) {
      car.finished = true;
      car.finishTime = state.time;
    }
  }

  function collide() {
    let events = 0;
    const cars = state.cars;
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i];
        const b = cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 30 * 30 || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (30 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const swap = Math.min(a.speed, b.speed) * 0.25;
        a.speed -= swap * 0.4;
        b.speed -= swap * 0.4;
        if (a === state.player || b === state.player) events |= EVENT_BUMP;
      }
    }
    return events;
  }

  function step(dt, drive) {
    let events = 0;
    if (state.phase === 'countdown') {
      state.countT += dt;
      const beat = Math.ceil(COUNTDOWN - state.countT);
      if (beat !== state.lastCount && beat >= 0) {
        state.lastCount = beat;
        events |= EVENT_COUNT;
      }
      if (state.countT >= COUNTDOWN) {
        state.phase = 'racing';
        for (const car of state.cars) car.lapStart = 0;
        events |= EVENT_COUNT;
      }
      // Cars can rev but not move during the countdown.
      return events;
    }
    state.time += dt;
    events |= stepPlayer(dt, drive);
    for (const rival of state.rivals) stepRival(rival, dt);
    events |= collide();
    const sorted = [...state.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    state.position = sorted.indexOf(state.player) + 1;
    state.standings = sorted;
    return events;
  }

  reset();
  state.standings = state.cars;
  return { state, reset, step };
}

/** A simple racing-line driver used for screenshots and attract mode. */
export function autopilotDrive(state) {
  const car = state.player;
  const look = 10 + Math.max(0, car.speed) * 0.13;
  const aim = pointAt(state.track, car.progressIndex, look, 0);
  let dh = Math.atan2(aim.y - car.y, aim.x - car.x) - car.angle;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  const here = state.track.samples[car.progressIndex];
  const ahead = state.track.samples[(car.progressIndex + 30) % state.track.count];
  const bend = Math.max(Math.abs(here.bend), Math.abs(ahead.bend) * 0.92);
  // Aim at the rivals' cornering pace: full throttle until the bend ahead
  // demands less speed than the car is carrying.
  const cornerSpeed = CAR.topSpeed * Math.max(0.42, 1 - bend * 1.15);
  let blocked = false;
  let tailgating = false;
  for (const other of state.cars) {
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const forward = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
    const lateral = Math.abs(-dx * Math.sin(car.angle) + dy * Math.cos(car.angle));
    if (forward > 0 && lateral < 17) {
      if (forward < 58) blocked = true;
      if (forward < 36) tailgating = true;
    }
  }
  return {
    steer: dh > 0.06 ? 1 : dh < -0.06 ? -1 : 0,
    throttle: car.speed < cornerSpeed + 26 && !blocked,
    brake: car.speed > cornerSpeed + 34 || tailgating,
    drift: false,
  };
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
