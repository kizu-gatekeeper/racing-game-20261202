// The Canyon Rush circuit: a closed Catmull-Rom loop through the control
// points in config, resampled evenly so progress, lap counting and the
// rivals' racing line all read the same table of samples.

import { TRACK } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the sampled loop: positions, headings and curvature per sample. */
export function buildTrack() {
  const pts = TRACK.points;
  const raw = [];
  for (let i = 0; i < pts.length; i += 1) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let s = 0; s < 24; s += 1) raw.push(catmullRom(p0, p1, p2, p3, s / 24));
  }
  // Resample evenly by arc length so sample index tracks distance fairly.
  const total = TRACK.samples;
  const cumulative = [0];
  for (let i = 1; i <= raw.length; i += 1) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cumulative.push(cumulative[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cumulative[cumulative.length - 1];
  const samples = [];
  let seg = 0;
  for (let i = 0; i < total; i += 1) {
    const target = (i / total) * length;
    while (seg < raw.length - 1 && cumulative[seg + 1] < target) seg += 1;
    const a = raw[seg % raw.length];
    const b = raw[(seg + 1) % raw.length];
    const span = cumulative[seg + 1] - cumulative[seg] || 1;
    const f = (target - cumulative[seg]) / span;
    samples.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f });
  }
  for (let i = 0; i < total; i += 1) {
    const prev = samples[(i - 2 + total) % total];
    const next = samples[(i + 2) % total];
    const cur = samples[i];
    cur.heading = Math.atan2(next.y - prev.y, next.x - prev.x);
  }
  for (let i = 0; i < total; i += 1) {
    const cur = samples[i];
    // Signed bend over the lookahead window; rivals slow for sharp bends.
    let dh = samples[(i + 10) % total].heading - samples[(i - 10 + total) % total].heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    cur.bend = dh;
  }
  return { samples, length, count: total, halfWidth: TRACK.halfWidth };
}

/** Index of the sample nearest to (x, y), searching near a hint first. */
export function nearestIndex(track, x, y, hint) {
  const n = track.count;
  let best = hint;
  let bestDist = Infinity;
  // Local window first: a car moves a sample or two per step, and a tight
  // window stops a hairpin's exit samples (close in space, far along the
  // lap) from stealing the car's progress.
  for (let off = -14; off <= 14; off += 1) {
    const i = (hint + off + n) % n;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  if (bestDist < 260 * 260) return { index: best, distance: Math.sqrt(bestDist) };
  // Off in the scenery somewhere odd: fall back to a full scan.
  for (let i = 0; i < n; i += 1) {
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

/** The point `ahead` samples in front of `index`, shifted sideways. */
export function pointAt(track, index, ahead, lateral) {
  const i = ((Math.round(index + ahead) % track.count) + track.count) % track.count;
  const s = track.samples[i];
  const nx = Math.cos(s.heading + Math.PI / 2);
  const ny = Math.sin(s.heading + Math.PI / 2);
  return { x: s.x + nx * lateral, y: s.y + ny * lateral, heading: s.heading };
}
