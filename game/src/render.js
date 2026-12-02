// Renderer: the whole circuit fits the 1280x720 field, drawn fresh each
// frame — canyon grass and sand, the asphalt loop with kerbs and a
// checkered start line, grandstands, trees and rocks, then the cars and
// the HUD: lap counter, race position, speed readout, lap times and the
// title / countdown / results screens laid over the track.

import { FIELD, PALETTE, FONT, TOTAL_LAPS } from './config.js';
import { createRandom } from './random.js';
import { formatTime } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function buildScenery(seed, track) {
  const rnd = createRandom(seed);
  const trees = [];
  const rocks = [];
  const tufts = [];
  const clear = (x, y, r) => {
    for (let i = 0; i < track.samples.length; i += 14) {
      const s = track.samples[i];
      if ((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) < (track.halfWidth + r) * (track.halfWidth + r)) return false;
    }
    return x > 18 && x < 1262 && y > 18 && y < 702;
  };
  for (let i = 0; i < 90 && trees.length < 46; i += 1) {
    const x = rnd.range(24, 1256);
    const y = rnd.range(24, 696);
    if (clear(x, y, 30)) trees.push({ x, y, r: rnd.range(11, 21) });
  }
  for (let i = 0; i < 60 && rocks.length < 18; i += 1) {
    const x = rnd.range(24, 1256);
    const y = rnd.range(24, 696);
    if (clear(x, y, 22)) rocks.push({ x, y, r: rnd.range(6, 13), a: rnd.range(0, 6.3) });
  }
  for (let i = 0; i < 260; i += 1) tufts.push({ x: rnd.range(8, 1272), y: rnd.range(8, 712), s: rnd.range(2, 5) });
  return { trees, rocks, tufts };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scenery = null;
  let scenerySeed = -1;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function view() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    return {
      scale,
      ox: (canvas.width - FIELD.width * scale) / 2,
      oy: (canvas.height - FIELD.height * scale) / 2,
    };
  }

  function drawTrack(state) {
    const track = state.track;
    const pts = track.samples;
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(-60, -60, FIELD.width + 120, FIELD.height + 120);
    // Mown stripes and a sandy infield patch give the grass some life.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 8; i += 1) if (i % 2 === 0) ctx.fillRect(i * 160 - 60, -60, 80, FIELD.height + 120);
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.ellipse(620, 360, 300, 165, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.grass;
    ctx.beginPath();
    ctx.ellipse(620, 360, 252, 128, 0.2, 0, Math.PI * 2);
    ctx.fill();
    if (!scenery || scenerySeed !== state.scenerySeed) {
      scenery = buildScenery(state.scenerySeed, track);
      scenerySeed = state.scenerySeed;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    for (const t of scenery.tufts) ctx.fillRect(t.x, t.y, t.s, 2);
    // Dirt shoulder, then asphalt.
    const trace = (width, style) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();
    };
    trace(track.halfWidth * 2 + 34, PALETTE.dirt);
    trace(track.halfWidth * 2 + 16, PALETTE.kerbWhite);
    // Kerbs: alternating red segments over the white base.
    ctx.lineWidth = track.halfWidth * 2 + 16;
    ctx.strokeStyle = PALETTE.kerbRed;
    ctx.setLineDash([26, 26]);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    trace(track.halfWidth * 2, PALETTE.asphalt);
    trace(3, 'rgba(255,255,255,0.35)');
    // Dashed centre line, kept subtle.
    ctx.strokeStyle = 'rgba(247,245,238,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 30]);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    drawStartLine(track);
    drawGrandstand();
    for (const r of scenery.rocks) drawRock(r);
    for (const t of scenery.trees) drawTree(t);
  }

  function drawStartLine(track) {
    const s = track.samples[0];
    const nx = Math.cos(s.heading + Math.PI / 2);
    const ny = Math.sin(s.heading + Math.PI / 2);
    const tx = Math.cos(s.heading);
    const ty = Math.sin(s.heading);
    const cell = (track.halfWidth * 2) / 8;
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 8; i += 1) {
        const off = -track.halfWidth + i * cell;
        const cx = s.x + nx * off + tx * (row - 1) * cell * 0.5;
        const cy = s.y + ny * off + ty * (row - 1) * cell * 0.5;
        ctx.fillStyle = (i + row) % 2 === 0 ? '#111' : '#f7f5ee';
        ctx.save();
        ctx.translate(cx + nx * cell / 2, cy + ny * cell / 2);
        ctx.rotate(s.heading);
        ctx.fillRect(-cell * 0.28, -cell / 2, cell * 0.56, cell);
        ctx.restore();
      }
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('START / FINISH', s.x - tx * 26, s.y - ty * 26);
  }

  function drawGrandstand() {
    ctx.save();
    ctx.translate(455, 268);
    ctx.rotate(0.03);
    ctx.fillStyle = '#6d4c2f';
    ctx.fillRect(-95, -30, 190, 60);
    ctx.fillStyle = '#8a6238';
    for (let r = 0; r < 4; r += 1) ctx.fillRect(-95, -30 + r * 15, 190, 4);
    const rnd = createRandom(7);
    for (let i = 0; i < 130; i += 1) {
      ctx.fillStyle = rnd.pick(['#e5534b', '#f2c94c', '#2fb7e8', '#f4f6ef', '#9b6dd6', '#f2a541']);
      ctx.beginPath();
      ctx.arc(rnd.range(-88, 88), rnd.range(-26, 26), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CANYON RUSH', 0, -40);
    ctx.restore();
  }

  function drawTree(t) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(t.x + 4, t.y + 5, t.r, t.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeLight;
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRock(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.a);
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(-r.r, r.r * 0.6);
    ctx.lineTo(-r.r * 0.3, -r.r);
    ctx.lineTo(r.r * 0.8, -r.r * 0.4);
    ctx.lineTo(r.r, r.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCar(car, isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#14161a';
    for (const [wx, wy] of [[10, -10], [10, 10], [-11, -10], [-11, 10]]) {
      ctx.fillRect(wx - 4, wy - 2.6, 8, 5.2);
    }
    // Body with a nose taper, cockpit and rear wing.
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(9, -7.5);
    ctx.lineTo(-13, -8.5);
    ctx.lineTo(-17, -5);
    ctx.lineTo(-17, 5);
    ctx.lineTo(-13, 8.5);
    ctx.lineTo(9, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-2, -8.5, 5, 17);
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 6.4, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.color;
    ctx.fillRect(-18.5, -10.5, 4, 21);
    ctx.fillStyle = '#f7f5ee';
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPlayer ? '1' : '7', 10.5, 0.5);
    ctx.restore();
    if (isPlayer) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(car.x, car.y - 30);
      ctx.lineTo(car.x - 6, car.y - 40);
      ctx.lineTo(car.x + 6, car.y - 40);
      ctx.closePath();
      ctx.fill();
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(state, bestLap) {
    const p = state.player;
    panel(14, 14, 208, 86);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 25px ${FONT}`;
    ctx.fillText(`LAP ${Math.max(1, Math.min(p.lap, TOTAL_LAPS))}/${TOTAL_LAPS}`, 28, 48);
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = state.position === 1 ? PALETTE.gold : PALETTE.text;
    ctx.fillText(`POS ${state.position}/4`, 28, 76);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(p.offTrack ? 'OFF TRACK — DIRT!' : 'CANYON RUSH CIRCUIT', 28, 94);
    // Speed readout, bottom right, big and unmissable.
    panel(1052, 596, 214, 110);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(`${Math.round(Math.abs(p.speed) * 0.62)}`, 1196, 652);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('km/h', 1248, 652);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`TIME ${formatTime(state.time)}`, 1248, 682);
    // Lap times, bottom left.
    panel(14, 606, 250, 100);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`LAST LAP  ${formatTime(p.lastLap)}`, 28, 634);
    ctx.fillText(`BEST LAP  ${formatTime(p.bestLap || bestLap)}`, 28, 660);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`SESSION BEST  ${formatTime(bestLap)}`, 28, 686);
    // Live standings strip, top centre.
    panel(452, 14, 376, 40);
    ctx.font = `700 15px ${FONT}`;
    const order = state.standings ?? state.cars;
    order.forEach((car, i) => {
      ctx.fillStyle = car === p ? PALETTE.gold : PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1} ${car.name}`, 524 + i * 78, 40);
    });
  }

  function centreText(lines, baseY) {
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
      ctx.font = line.font;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, FIELD.width / 2, baseY + i * line.gap);
    });
  }

  function draw(state, screen, bestLap) {
    const v = view();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#24361f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
    drawTrack(state);
    for (const car of state.cars) drawCar(car, car === state.player);
    drawHud(state, bestLap);
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(10,14,8,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      centreText([
        { text: 'CANYON RUSH', font: `900 84px ${FONT}`, color: PALETTE.accent, gap: 0 },
        { text: 'G R A N D   P R I X', font: `800 30px ${FONT}`, color: PALETTE.text, gap: 52 },
        { text: `${TOTAL_LAPS} laps · 3 rivals · one checkered flag`, font: `600 20px ${FONT}`, color: PALETTE.muted, gap: 46 },
        { text: 'ARROWS / WASD drive · SPACE drift · DOWN brake & reverse', font: `600 18px ${FONT}`, color: PALETTE.text, gap: 64 },
        { text: 'Press ENTER or click to race', font: `800 24px ${FONT}`, color: PALETTE.gold, gap: 40 },
      ], 218);
    } else if (state.phase === 'countdown' && screen === SCREEN_PLAY) {
      const n = Math.ceil(3.2 - state.countT);
      centreText([
        { text: n > 0 ? String(n) : 'GO!', font: `900 110px ${FONT}`, color: n > 0 ? PALETTE.text : '#57d977', gap: 0 },
      ], 330);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,14,8,0.5)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      centreText([{ text: 'PAUSED', font: `900 64px ${FONT}`, color: PALETTE.text, gap: 0 }], 350);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(10,14,8,0.62)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const pos = state.position;
      const word = pos === 1 ? 'YOU WIN!' : pos === 2 ? '2ND PLACE' : pos === 3 ? '3RD PLACE' : '4TH PLACE';
      centreText([
        { text: 'FINISH!', font: `900 70px ${FONT}`, color: PALETTE.accent, gap: 0 },
        { text: word, font: `800 40px ${FONT}`, color: pos === 1 ? PALETTE.gold : PALETTE.text, gap: 58 },
      ], 205);
      panel(440, 330, 400, 178);
      ctx.textAlign = 'left';
      ctx.font = `700 19px ${FONT}`;
      (state.standings ?? state.cars).forEach((car, i) => {
        ctx.fillStyle = car === state.player ? PALETTE.gold : PALETTE.text;
        const detail = car.finished ? formatTime(car.finishTime) : `lap ${Math.max(1, Math.min(car.lap, TOTAL_LAPS))}`;
        ctx.fillText(`${i + 1}.  ${car.name}`, 468, 368 + i * 36);
        ctx.textAlign = 'right';
        ctx.fillText(detail, 812, 368 + i * 36);
        ctx.textAlign = 'left';
      });
      centreText([
        { text: `Your best lap ${formatTime(state.player.bestLap)}`, font: `600 19px ${FONT}`, color: PALETTE.muted, gap: 0 },
        { text: 'Press ENTER or click to race again', font: `800 21px ${FONT}`, color: PALETTE.gold, gap: 38 },
      ], 556);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
